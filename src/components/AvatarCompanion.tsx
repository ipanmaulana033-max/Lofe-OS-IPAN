import React from 'react';
import { CompanionAvatar, type CompanionAvatarProps } from './CompanionAvatar';

export const AvatarCompanion: React.FC<CompanionAvatarProps & { preferArtwork?: boolean }> = ({
  preferArtwork: _ignored,
  ...props
}) => {
  return <CompanionAvatar {...props} />;
};
