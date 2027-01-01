import Phaser from 'phaser';
import { CampaignScene } from '../scenes/CampaignScene';
import { CinematicScene } from '../scenes/CinematicScene';
import { CrimeViewScene } from '../scenes/CrimeViewScene';
import { GlassScene } from '../scenes/GlassScene';
import { TransitionScene } from '../scenes/TransitionScene';
import { VIEW } from '../design/constants';
import { gameWidth, measureScreen } from '../design/screen';
import { BootScene } from '../scenes/BootScene';
import { ExplorationScene } from '../scenes/ExplorationScene';
import { CouncilScene } from '../scenes/CouncilScene';
import { NightWalkScene } from '../scenes/NightWalkScene';
import { NightScene } from '../scenes/NightScene';
import { GameOverScene } from '../scenes/GameOverScene';

measureScreen();

export const GAME_CONFIG: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: gameWidth(),
  height: VIEW.h * VIEW.scale,
  backgroundColor: '#06060f',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    roundPixels: true,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  scene: [BootScene, ExplorationScene, CouncilScene, NightScene, NightWalkScene, GameOverScene, CampaignScene, CinematicScene, CrimeViewScene, GlassScene, TransitionScene],
};
