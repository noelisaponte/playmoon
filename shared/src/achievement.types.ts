
/**
 * Represents an achievement to be used
 * - `achievementName`: string
 * - `completed`: if the achievement is completed or not
 */
export interface AchievementInfo {
  achievementName: string;
  completed: boolean;
}
export interface PlayerAchievement {
    playerIndex: number;
    achievement: AchievementInfo;
}

export interface GameAchievementHandler {
    obtainedAchievements(state: unknown, move: unknown, playerIndex: number, moverIndex: number): AchievementInfo[];
}


export const uno4draw4s: AchievementInfo = {
    achievementName: "Have a hand containing 4 draw 4s in UNO",
    completed: false,
};
export const unoWin: AchievementInfo = {
    achievementName: "Win a game of UNO",
    completed: false,
};
export const uno4SameColor: AchievementInfo = {
    achievementName: "Have a hand containing 4 of the same color in UNO",
    completed: false,
};
export const uno4PlayerGame: AchievementInfo = {
    achievementName: "Be in a game of 4 players in UNO",
    completed: false,
};
export const unoLose: AchievementInfo = {
    achievementName: "Lose a game of UNO",
    completed: false,
};
export const guessPlay: AchievementInfo = {
    achievementName: "Play a game of Guessgame",
    completed: false,
};

export const guessWin: AchievementInfo = {
    achievementName: "Win a game of Guessgame",
    completed: false,
};

export const guessLose: AchievementInfo = {
    achievementName: "Lose a game of Guessgame",
    completed: false,
};

export const nimPlay: AchievementInfo = {
    achievementName: "Play a game of nim",
    completed: false,
};

export const nimWin: AchievementInfo = {
    achievementName: "Win a game of nim",
    completed: false,
};

export const nimLose: AchievementInfo = {
    achievementName: "Lose a game of nim",
    completed: false,
};
export let achievementList: AchievementInfo[] | null = 
[
    uno4PlayerGame, uno4SameColor, uno4draw4s, unoLose, unoWin, guessLose, guessPlay, guessWin, nimLose, nimPlay, nimWin
];
