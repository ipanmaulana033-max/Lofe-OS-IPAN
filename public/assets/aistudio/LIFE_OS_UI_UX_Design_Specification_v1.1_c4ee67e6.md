# LIFE OS --- UI/UX Design Specification

**Versi:** 1.1 --- Colorful Pastel & 3D Personal Character\
**Status:** Design direction approved\
**Platform:** Responsive web + PWA

## 1. Design vision

LIFE OS should feel like a cheerful personal companion, not a rigid
corporate task manager. The interface is colorful, warm, expressive, and
playful while remaining clear, fast, and useful.

**Design concept:** Colorful Pastel + Personal 3D Character\
**Product promise:** Make Every Day Count.

### Approved direction

-   Personal character: a 3D cartoon avatar intended to resemble the
    user.
-   Visual style: colorful pastel.
-   Interaction: dashboard + AI chat + push notifications.
-   AI: Gemini primary, DeepSeek alternative.
-   Voice: text-first; voice later.
-   Autonomy: AI may create tasks automatically when intent is clear;
    calendar scheduling requires explicit confirmation.

### Character likeness constraint

The avatar should not invent the user's facial appearance. Until the
user provides a reference photo or confirms a written appearance
description, implement a neutral customizable placeholder avatar. Once a
reference is provided, create a stylized 3D cartoon interpretation while
preserving recognizable, non-sensitive visual features. Provide controls
for hairstyle, glasses, outfit, and accessories so the user can correct
the result.

## 2. Brand and visual language

### Brand personality

-   Cheerful, encouraging, curious.
-   Friendly rather than childish.
-   Optimistic without guilt-tripping.
-   Playful details with disciplined information hierarchy.

### Color tokens

  Token              Hex         Usage
  ------------------ ----------- ----------------------------
  `brand.lavender`   `#8172E8`   Primary actions, AI, focus
  `brand.coral`      `#FFA69E`   Personal tasks, highlights
  `brand.butter`     `#FFD477`   Goals, rewards, attention
  `brand.mint`       `#83D5B7`   Habits, success, wellbeing
  `brand.sky`        `#8FC5F7`   Calendar, information
  `brand.pink`       `#F4AFCF`   Creative projects, rewards
  `surface.cream`    `#FFF7EA`   Main light background
  `surface.white`    `#FFFFFF`   Cards and dialogs
  `text.ink`         `#302D42`   Main text
  `text.muted`       `#777487`   Secondary text
  `border.soft`      `#EEEAF2`   Dividers and outlines

Use color as a category cue, not as the only way to communicate status.
Ensure text contrast and offer accessible dark-mode tokens.

### Typography

-   Headings: Poppins, semibold/bold.
-   Body: Inter or a similarly legible sans-serif.
-   Numeric metrics: tabular numerals.
-   Avoid excessive all-caps and decorative display fonts in dense task
    views.

### Shape, spacing, elevation

-   Main cards: 20--24px radius.
-   Small chips: pill radius.
-   Inputs: 12--16px radius.
-   Spacing scale: 4, 8, 12, 16, 20, 24, 32px.
-   Use soft shadows sparingly; prefer subtle surface contrast.
-   Keep motion short and purposeful; respect reduced-motion
    preferences.

## 3. Personal 3D character system

The avatar is the visual anchor and emotional companion of LIFE OS.

### Avatar states

1.  `greeting`: cheerful wave for morning welcome.
2.  `thinking`: hand on chin while AI prepares a response.
3.  `encouraging`: thumbs-up or supportive gesture.
4.  `celebrating`: confetti/cheer after a completed quest.
5.  `focused`: studying or working at a desk.
6.  `resting`: calm pose for evening wind-down.
7.  `운동` / `active`: sporty outfit or post-exercise pose. Use a safe
    identifier such as `active` in code.
8.  `sleepy`: pajamas and sleepy expression for bedtime reminder.

### Avatar implementation

-   Use a reusable `AvatarCompanion` component.
-   Props: `mood`, `size`, `outfit`, `accessory`, `animated`.
-   Keep a static fallback image for slow connections and reduced
    motion.
-   Do not make the avatar block access to tasks or navigation.
-   Do not show a negative or disappointed expression when users miss
    tasks.
-   Character customization is cosmetic and optional.

### Character reactions

-   Completing task: short celebration, then return to neutral.
-   Completing daily quest: celebrate and show XP earned.
-   Missed task: supportive neutral response; offer reschedule or leave
    unscheduled.
-   Overloaded day: encouraging message to review priorities and take a
    break.
-   Private health routine: use a neutral, discreet avatar state and
    generic notification copy.

## 4. Navigation and responsive shell

### Desktop layout

-   Left sidebar, width approximately 232--248px.
-   Main content max width approximately 1440px.
-   Optional AI companion panel on the right, approximately 320--360px.
-   Quick capture button accessible from the top bar.
-   Sidebar can collapse.

Primary navigation: 1. Home 2. Tasks 3. Calendar 4. Projects 5. Routines
6. AI Buddy 7. Insights 8. Settings

### Mobile layout

-   Bottom navigation: Home, Tasks, Calendar, AI, More.
-   More contains Projects, Routines, Insights, Settings.
-   Floating quick-add button where it does not obscure navigation.
-   AI chat uses a full-screen mobile route.
-   Cards stack in one column.
-   Target viewport: 360px and 390px widths.

### Tablet

-   Collapsible sidebar or compact rail.
-   Two-column dashboard where space permits.
-   AI panel becomes a drawer.

## 5. Screen specifications

## 5.1 Onboarding

Purpose: configure only what is needed to get started.

Steps: 1. Welcome screen with avatar placeholder and product promise. 2.
Display name and timezone. 3. Select initial life areas: Work, Projects,
Career & Learning, Personal, Health & Routine. 4. Configure notification
channels: Web Push and optional Telegram. 5. Optional initial routines.
6. Avatar customization can be skipped.

Do not force users to configure every routine during onboarding.

## 5.2 Home dashboard

### Desktop hierarchy

1.  Greeting header with date and avatar.
2.  Daily Quest card with completion progress.
3.  Three daily priorities.
4.  Today's schedule.
5.  Task overview and overdue section.
6.  Routine check-in cards.
7.  Active project cards.
8.  AI Buddy insight.

### Mobile hierarchy

1.  Greeting + compact avatar.
2.  Daily Quest.
3.  Three priorities.
4.  Next event.
5.  Tasks due today.
6.  Routine cards.
7.  AI Buddy prompt.

### Dashboard components

-   `GreetingHeader`
-   `AvatarCompanion`
-   `DailyQuestCard`
-   `PriorityTaskCard`
-   `TodayAgendaCard`
-   `TaskProgressCard`
-   `RoutineCheckInCard`
-   `ProjectMiniCard`
-   `AIBuddyInsightCard`
-   `QuickCaptureButton`

Keep the daily focus area visually dominant. Avoid showing too many
charts above the fold.

## 5.3 Tasks

-   Default view: Today.
-   Tabs/filters: Today, Upcoming, Overdue, Completed.
-   Task card shows title, priority, project/category, due time if
    present, and completion control.
-   Quick add supports natural-language input but does not invent dates.
-   Task details include description, subtasks, estimate, due date,
    priority, project, and source.
-   Completion animation is brief and can be disabled.
-   Use calm empty states with the avatar offering a helpful next
    action.

## 5.4 Calendar

-   Desktop default: week view with agenda list.
-   Mobile default: chronological agenda list.
-   Existing saved events and AI schedule proposals must look different.
-   Proposal card includes date/time, conflict warning if any, Confirm
    and Reject actions.
-   No event mutation is applied until the user confirms.
-   Use timezone-aware date formatting.

## 5.5 Projects

Project cards use a restrained pastel accent and show: - Project name. -
Status. - Progress based on linked tasks, clearly labeled as an
estimate. - Next action. - Target date if set.

Allow grouping across work and personal projects without exposing
confidential company data.

## 5.6 Routines

-   Routine tiles with icon/illustration, schedule, and check-in.
-   Weekly pattern selector.
-   Snooze and skip controls.
-   Streak is optional and should never shame the user.
-   Private routines use discreet labels and generic notification
    content.
-   User can pause a routine without losing history.

## 5.7 AI Buddy chat

Visual treatment: - Friendly avatar near assistant messages. -
Conversation bubbles with readable line length. - Suggested prompt
chips. - Action cards for created tasks. - Schedule proposal cards with
explicit confirmation. - Provider label: Gemini or DeepSeek. -
Typing/thinking animation is subtle.

Example prompts: - "Apa tiga prioritas terbaik hari ini?" - "Tambahkan
tugas untuk menyiapkan laporan mingguan." - "Bantu pecah proyek ini
menjadi langkah kecil." - "Cari waktu yang memungkinkan untuk review
proyek minggu ini."

Never show hidden reasoning or chain-of-thought. Show concise
explanations and verified action outcomes.

## 5.8 Insights

-   Weekly completion summary.
-   Task carry-over.
-   Routine consistency.
-   Time/effort distribution by category where data exists.
-   Reflection prompts.
-   Recommendations with a short "why this suggestion" explanation.

Avoid judgmental language, arbitrary productivity scores, or implying
that missed tasks mean failure.

## 5.9 Settings

Sections: - Profile and timezone. - AI provider. - Notification
channels. - Quiet hours. - Telegram connection. - Avatar
customization. - Memory management. - Privacy and data export/delete. -
Theme and motion preferences.

## 6. Gamification system

Gamification should encourage consistency without becoming another
source of pressure.

### XP

-   Award XP for completing tasks and routines.
-   Keep values configurable server-side.
-   Do not award duplicate XP for the same completion event.
-   Reversing a completion should have a transparent policy; avoid
    silently removing earned progress.

### Quests

-   Daily quest: choose up to three focus tasks.
-   Weekly quest: one or two meaningful goals.
-   User can edit or dismiss a quest.
-   Quest completion should not be required to use the app.

### Levels and badges

-   Cosmetic progression only.
-   Unlock avatar accessories, backgrounds, poses, and themes.
-   Do not gate core functionality behind levels or streaks.

### Streaks

-   Optional.
-   Allow rest days or flexible cadence.
-   Do not reset all progress harshly after a missed day.
-   Provide "continue today" encouragement.

## 7. Interaction and motion

-   Task complete: subtle check animation and brief character
    celebration.
-   Daily quest progress: smooth progress update.
-   New badge: small reveal, dismissible.
-   AI thinking: avatar thinking pose and short status label.
-   Navigation: fast transitions; no long animated page transitions.
-   Respect `prefers-reduced-motion`.
-   Avoid confetti on every small action; reserve for meaningful
    milestones.

## 8. Accessibility and usability

-   Minimum 4.5:1 contrast for normal text where practical.
-   Keyboard-accessible navigation and dialogs.
-   Visible focus rings.
-   Inputs have labels and helpful validation.
-   Do not use color as the only status indicator.
-   Touch targets should be comfortable on mobile.
-   Support screen readers with meaningful labels.
-   Provide reduced-motion mode.
-   Test light and dark modes.

## 9. UI component inventory

Shared: - `AppShell` - `DesktopSidebar` - `MobileBottomNav` - `TopBar` -
`AvatarCompanion` - `ColorCard` - `StatusBadge` - `ProgressBar` -
`EmptyState` - `ConfirmDialog` - `Toast` - `QuickCapture`

Feature: - `DailyQuestCard` - `PriorityTaskCard` - `TaskRow` -
`TaskDetailPanel` - `AgendaList` - `CalendarWeekView` -
`ScheduleProposalCard` - `RoutineTile` - `ProjectCard` - `ChatMessage` -
`AssistantActionCard` - `WeeklyInsightCard` - `AvatarCustomizer`

## 10. Frontend implementation guidance

-   Use CSS variables/design tokens; do not hard-code colors throughout
    components.
-   Build shared components before duplicating card layouts.
-   Use semantic variants, e.g. `tone="lavender"`, rather than arbitrary
    hex props everywhere.
-   Use a consistent icon library such as Lucide.
-   Keep data and business rules out of presentational components.
-   Add skeletons and empty states for async data.
-   Use optimistic UI only for reversible interactions and reconcile
    with server response.
-   For task creation, show success only after persistence is confirmed.
-   For schedule proposals, show pending status until user confirms and
    the server verifies success.
-   Use static avatar fallback assets if 3D/animated assets are not
    ready.
-   Avoid loading large 3D models on every screen; lazy-load character
    assets and provide a lightweight mobile fallback.

## 11. Design acceptance criteria

The UI/UX direction is accepted when: - The interface clearly feels
colorful pastel and playful. - A consistent 3D personal avatar appears
in greeting and assistant experiences. - The avatar can be
replaced/customized once a user reference is available. - Dashboard
prioritizes three focus tasks and today's agenda. - Desktop, tablet, and
mobile layouts are usable. - Task and schedule action policies remain
intact. - Color contrast and reduced-motion behavior are tested. -
Gamification never blocks essential productivity features. - Sensitive
routines remain discreet. - The interface remains readable and does not
become visually cluttered.

## 12. Handoff prompt for DeepSeek/OpenCode

Implement the LIFE OS UI according to this design specification. First
inspect the existing repository and report the current structure. Then
build the shared design tokens, responsive app shell, navigation, and
dashboard as the first vertical slice. Use a neutral customizable avatar
placeholder until the user provides a reference photo. Do not invent the
user's facial appearance. Keep all existing product security and AI
autonomy rules: tasks may be created automatically when intent is clear;
calendar changes require explicit confirmation. Do not implement all
screens in one pass. Run typecheck, lint, tests, and build after each
slice and report actual outcomes.
