import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevelInfo,
  calculateXpForTask,
  detectScheduleConflicts,
  formatNotificationPayload,
  generateRuleBasedRecommendations,
  getAssetSheetCropForMood,
  getBaselineMoodForHour,
  getDueRemindersForSlot,
  getHourInTimezone,
  getUnlockedCosmetics,
  isTimeInQuietHours,
  POMODORO_PRESETS,
  POMODORO_SESSION_XP,
  sanitizeContextForAi,
  selectSessionFocusTasks,
} from './productivityRules';
import type { CalendarEvent, CustomReminder, Habit, MemoryItem, Project, Task } from '../types/lifeos';

test('calculateXpForTask assigns expected XP per priority', () => {
  assert.equal(calculateXpForTask('P1'), 50);
  assert.equal(calculateXpForTask('P2'), 35);
  assert.equal(calculateXpForTask('P3'), 25);
  assert.equal(calculateXpForTask('P4'), 15);
});

test('calculateLevelInfo advances progressively without negative overflow', () => {
  const lv1 = calculateLevelInfo(0);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.progressPercent, 0);

  const lv2 = calculateLevelInfo(100);
  assert.equal(lv2.level, 2);

  const lv3 = calculateLevelInfo(250);
  assert.equal(lv3.level, 3);
});

test('detectScheduleConflicts flags overlapping calendar events and ignores non-overlapping', () => {
  const events: Pick<CalendarEvent, 'title' | 'date' | 'startTime' | 'endTime'>[] = [
    { title: 'HR Weekly Sync', date: '2026-12-11', startTime: '14:00', endTime: '15:30' },
  ];

  const conflict = detectScheduleConflicts('2026-12-11', '15:00', '16:00', events);
  assert.ok(conflict && conflict.includes('HR Weekly Sync'));

  const clear = detectScheduleConflicts('2026-12-11', '15:30', '16:30', events);
  assert.equal(clear, null);
});

test('sanitizeContextForAi strictly excludes private health routines and sensitive memories', () => {
  const habits: Habit[] = [
    {
      id: 'h1',
      userId: 'u1',
      name: 'Olahraga Sore',
      category: 'Health & Routine',
      localTime: '17:30',
      activeDays: [1, 3, 5],
      timezone: 'Asia/Jakarta',
      isPrivate: false,
      isActive: true,
      streakCount: 2,
    },
    {
      id: 'h2',
      userId: 'u1',
      name: 'Minum Obat Malam 50mg',
      category: 'Health & Routine',
      localTime: '21:00',
      activeDays: [1, 2, 3, 4, 5, 6, 7],
      timezone: 'Asia/Jakarta',
      isPrivate: true,
      isActive: true,
      streakCount: 5,
    },
  ];
  const memories: MemoryItem[] = [
    {
      id: 'm1',
      userId: 'u1',
      memoryType: 'preference',
      content: 'Lebih produktif mengerjakan tugas strategis di pagi hari.',
      source: 'user',
      confidence: 1,
      isSensitive: false,
      isActive: true,
    },
    {
      id: 'm2',
      userId: 'u1',
      memoryType: 'routine',
      content: 'Detail resep medis rahasia',
      source: 'user',
      confidence: 1,
      isSensitive: true,
      isActive: true,
    },
  ];
  const tasks: Task[] = [];
  const projects: Project[] = [];
  const events: CalendarEvent[] = [];

  const sanitized = sanitizeContextForAi({ tasks, projects, events, habits, memories });
  assert.equal(sanitized.publicRoutines.length, 1);
  assert.equal(sanitized.publicRoutines[0].name, 'Olahraga Sore');
  assert.equal(sanitized.memories.length, 1);
  assert.equal(sanitized.memories[0].content, 'Lebih produktif mengerjakan tugas strategis di pagi hari.');
});

test('generateRuleBasedRecommendations explains priority & overdue reasons cleanly', () => {
  const tasks: Task[] = [
    {
      id: 't1',
      userId: 'u1',
      title: 'Draft KPI 2027',
      category: 'Work',
      status: 'todo',
      priority: 'P1',
      dueDate: '2026-12-07',
      isDailyFocus: true,
      xpAwarded: false,
      source: 'manual',
    },
  ];
  const recs = generateRuleBasedRecommendations(tasks, [], [], '2026-12-08');
  assert.equal(recs.length, 1);
  assert.equal(recs[0].stageLabel, 'Saran awal berbasis aturan');
  assert.ok(recs[0].reason.includes('Melewati tanggal target'));
});

test('getUnlockedCosmetics unlocks pastel_cardigan and focus_headphones at milestones', () => {
  const result = getUnlockedCosmetics({
    level: 3,
    completedTasksCount: 6,
    completedDeepFocusCount: 5,
    routineCheckinsCount: 3,
    dailyQuestsCompleted: 1,
  });
  assert.ok(result.unlockedOutfits.includes('pastel_cardigan'));
  assert.ok(result.unlockedAccessories.includes('focus_headphones'));
  assert.ok(result.unlockedAccessories.includes('star_pin'));
});

test('getBaselineMoodForHour returns time-appropriate companion mood', () => {
  assert.equal(getBaselineMoodForHour(8), 'greeting');
  assert.equal(getBaselineMoodForHour(14), 'neutral');
  assert.equal(getBaselineMoodForHour(20), 'resting');
  assert.equal(getBaselineMoodForHour(23), 'sleepy');
});

test('getHourInTimezone converts UTC instant accurately to Asia/Jakarta', () => {
  const utcInstant = new Date('2026-12-09T02:05:00Z');
  assert.equal(getHourInTimezone('Asia/Jakarta', utcInstant), 9);
  assert.equal(getHourInTimezone('UTC', utcInstant), 2);
});

test('getAssetSheetCropForMood maps all 8 core sheet moods cleanly within 2688x1512 bounds', () => {
  const row1Moods = ['neutral', 'greeting', 'thinking', 'encouraging'] as const;
  const row2Moods = ['celebrating', 'focused', 'resting', 'active'] as const;
  for (const m of [...row1Moods, ...row2Moods]) {
    const crop = getAssetSheetCropForMood(m);
    assert.ok(crop, `Expected crop for ${m}`);
    assert.ok(crop.x >= 0 && crop.x + crop.cropWidth <= crop.sheetWidth);
    assert.ok(crop.y >= 310 && crop.y + crop.cropHeight <= crop.sheetHeight);
  }
  assert.equal(getAssetSheetCropForMood('sleepy'), null);
});

test('POMODORO_PRESETS and session XP follow structured focus durations', () => {
  assert.equal(POMODORO_SESSION_XP, 30);
  assert.equal(POMODORO_PRESETS.classic.focusMinutes, 25);
  assert.equal(POMODORO_PRESETS.classic.shortBreakMinutes, 5);
  assert.equal(POMODORO_PRESETS.classic.longBreakMinutes, 15);
  assert.equal(POMODORO_PRESETS.deep.focusMinutes, 50);
  assert.equal(POMODORO_PRESETS.sprint.focusMinutes, 15);
});

test('getDueRemindersForSlot respects quiet hours, ignoreQuietHours, and private masking', () => {
  assert.equal(isTimeInQuietHours('04:40', '22:00', '06:00'), true);
  assert.equal(isTimeInQuietHours('12:00', '22:00', '06:00'), false);

  const reminders: CustomReminder[] = [
    {
      id: 'rem_subuh',
      userId: 'u1',
      title: 'Sholat Subuh',
      category: 'prayer',
      time: '04:40',
      days: [1, 2, 3, 4, 5, 6, 7],
      isPrivate: false,
      ignoreQuietHours: true,
      enabled: true,
    },
    {
      id: 'rem_muted',
      userId: 'u1',
      title: 'Cek Email',
      category: 'custom',
      time: '04:40',
      days: [1, 2, 3, 4, 5, 6, 7],
      isPrivate: false,
      ignoreQuietHours: false,
      enabled: true,
    },
    {
      id: 'rem_meds',
      userId: 'u1',
      title: 'Minum Obat Malam',
      category: 'medication',
      time: '21:00',
      days: [1, 2, 3, 4, 5, 6, 7],
      isPrivate: true,
      ignoreQuietHours: false,
      enabled: true,
    },
  ];

  const dueAtSubuh = getDueRemindersForSlot({
    reminders,
    currentTimeHHMM: '04:40',
    currentIsoWeekday: 2,
    quietHoursStart: '22:00',
    quietHoursEnd: '06:00',
  });
  assert.equal(dueAtSubuh.length, 1);
  assert.equal(dueAtSubuh[0].id, 'rem_subuh');

  const masked = formatNotificationPayload(
    {
      ...reminders[2],
      speechText: 'Jangan lupa minum obat malam',
    },
    '2026-12-09',
  );
  assert.ok(!masked.body.includes('Obat'));
  assert.ok(!masked.speechText.toLowerCase().includes('obat'));

  const prayerPayload = formatNotificationPayload(
    {
      title: 'Sholat Maghrib',
      category: 'prayer',
      message: 'Waktunya Maghrib.',
      speechText: 'Jangan Lupa Sholat Maghrib',
      isPrivate: false,
    },
    '2026-12-09',
  );
  assert.equal(prayerPayload.speechText, 'Jangan Lupa Sholat Maghrib');
});

test('selectSessionFocusTasks prioritizes explicitly selected tasks and falls back to daily focus queue', () => {
  const sampleTasks: Task[] = [
    {
      id: 't_p3',
      userId: 'u1',
      title: 'Rapikan catatan',
      category: 'Work',
      status: 'todo',
      priority: 'P3',
      isDailyFocus: false,
      xpAwarded: false,
      source: 'manual',
    },
    {
      id: 't_focus',
      userId: 'u1',
      title: 'Draft KPI 2027',
      category: 'Work',
      status: 'todo',
      priority: 'P1',
      isDailyFocus: true,
      xpAwarded: false,
      source: 'manual',
    },
    {
      id: 't_done',
      userId: 'u1',
      title: 'Sudah beres',
      category: 'Work',
      status: 'done',
      priority: 'P2',
      isDailyFocus: false,
      xpAwarded: true,
      source: 'manual',
    },
  ];

  const explicit = selectSessionFocusTasks(sampleTasks, ['t_p3', 't_done'], null);
  assert.deepEqual(explicit.map((t) => t.id), ['t_p3', 't_done']);

  const fallback = selectSessionFocusTasks(sampleTasks, [], null, 2);
  assert.deepEqual(fallback.map((t) => t.id), ['t_focus', 't_p3']);
});
