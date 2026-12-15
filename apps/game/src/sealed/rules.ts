import type { GameId } from '@tamga/content';
import { FINE, COMPENSATION, TOLL } from './mock/tidegate';
import { HOUSEHOLD_NEEDS } from './mock/granary';

/*
 * How to play each table, in plain words: shown before the game starts, and again from the board's
 * "How to play" button. The numbers come from the rules themselves, so the two cannot disagree.
 */

export interface GameRules {
  /** How to win, in one sentence. */
  goal: string;
  steps: readonly string[];
  /** What nobody can see, and why that makes the game fair. */
  hidden: string;
  /** What is left to chance, and who chooses it: said plainly, so a player knows why no two games are the same. */
  random: string;
  /** How long a game takes, and why: every step waits for the network. */
  time: string;
}

export const GAME_RULES: Record<GameId, GameRules> = {
  longWick: {
    goal: 'Burn the last piece of the wick, and win all the coins in the pot.',
    steps: [
      'On your turn, pay 1 coin to burn some of the wick, or skip your turn.',
      'Each turn burns a random amount. Every coin paid goes into the pot.',
      'On the live network a coin is 0.1 cUSDT, a confidential token: your stake and your balance stay sealed, and the prize is paid to you the same way.',
      'Whoever burns the last piece wins the pot. The story continues whoever wins.',
      'Tip: spend 30 lamp oil for a private hint about how much is left. Save some before you sit down: walking and resting on a bench fill the lamp again.',
    ],
    hidden: 'How long the wick is. Nobody can see it, so nobody can wait for the last turn and steal the pot.',
    random: 'How long the wick is, and how much each turn burns, are chosen at random by the Moon Well, the game’s random draw. Nobody picks them, not even the game.',
    time: 'You never know how long the wick is, so you do not know how long the game will last. It may end in a few turns or take many. Each turn waits for the network, about 20 to 30 seconds, so allow 5 to 10 minutes.',
  },
  tidegate: {
    goal: 'Get a machine part through 2 customs gates.',
    steps: [
      'At each gate, write a label for your crate and choose whether to hide a machine part inside.',
      `The inspector lets you pass, asks for ${TOLL} coins, or checks whether your label is true.`,
      `If he checks a crate with a hidden part, you are caught: you pay ${FINE} coins and start again.`,
      `If he checks an honest crate, he pays you ${COMPENSATION} coins.`,
      'On the live network your coins are cUSDT, a confidential token: tolls and fines are paid from your sealed balance, and Grell pays you back the same way.',
      'Tip: Grell’s ear usually twitches when he plans to check.',
    ],
    hidden: 'What is inside your crates. The inspector only learns whether the label is true or false.',
    random: 'Grell’s decision at each gate is drawn at random, in secret, before you pack your crate. His ear twitch is a hint that is right 3 times out of 4, so it is not a promise.',
    time: 'There are 2 gates, and every step waits for the network, about 20 to 30 seconds. Your first move can take longer while the sealing tools load. Allow 5 to 10 minutes.',
  },
  granary: {
    goal: 'Make the village’s food last 5 nights, and keep your own home fed.',
    steps: [
      'Each night, choose how many sacks of food to take. The other families choose too.',
      `Your home needs ${HOUSEHOLD_NEEDS} sacks a night. Extra sacks are saved for later.`,
      'If everyone together takes more than there is, the food runs out and you start again.',
      'Each morning you hear how much is left: plenty, low or critical.',
    ],
    hidden: 'What each family takes and exactly how much is left. Nobody can see it, so nobody panics.',
    random: 'How much the other families take each night, and how much food grows back each morning, are drawn at random.',
    time: 'There are 5 nights, and each night waits for the network several times. Allow about 10 minutes.',
  },
  lanternVote: {
    goal: 'Get at least 5 yes votes out of 8 to pass the petition to end the Glass Law.',
    steps: [
      'Choose yes or no. Then the seven others vote.',
      'All the votes are added up, and only the total is shown.',
      'The more families you talked to before, the more likely the villagers are to vote yes.',
      'If the petition does not pass, you can hold the vote again.',
    ],
    hidden: 'How each person voted. Nobody will ever find out, so everyone can vote honestly.',
    random: 'How the seven other villagers vote is drawn at random. Talking to more families before the vote makes a yes more likely.',
    time: 'The votes are sealed and added up one by one on the network. Allow about 5 minutes.',
  },
  lanternfall: {
    goal: 'Reach the stairs in the top right corner of 3 floors without being caught.',
    steps: [
      'Move one square at a time with the arrow keys or the arrow buttons.',
      'After each move, the guards take one step along their marked paths.',
      'If a guard ends up right next to you, you are caught: you lose a life and go back one floor.',
      'A lantern that says WARM means that guard is within two squares of you.',
    ],
    hidden: 'Where you are. Only you can see yourself. Every 5 moves the guards learn which quarter of the floor you are in.',
    random: 'Where the guards start and how they move are drawn at random, so every floor plays differently.',
    time: 'Every move waits for the network, about 25 seconds, and a floor takes around 20 moves. A whole run can take 30 minutes or more.',
  },
  appraisal: {
    goal: 'Have a higher card than Silas after 3 rounds.',
    steps: [
      'You can look at Silas’s card, but not your own. He can see yours, but not his.',
      'Each round, Silas moves first. Then you trade cards, keep yours, or swap it for a new random card.',
      'A trade only happens if Silas offered one in that round.',
      'Tip: Silas can see your card. If he wants to trade, yours is probably high.',
    ],
    hidden: 'Your own card. Nobody can show it to you, so nobody can cheat, not even Silas.',
    random: 'Both cards, Silas’s moves and any new card you draw are random.',
    time: 'There are 3 rounds, and each step waits for the network, about 20 to 30 seconds. Allow 5 to 10 minutes.',
  },
  giftRing: {
    goal: 'Give one person a secret present.',
    steps: [
      'The Moon Well secretly puts all eight people in a circle.',
      'Look privately to see who you give to. Nobody else can see it.',
      'Choose how many coins to give, and seal your present. On the live network they are cUSDT, a confidential token: your gift leaves your sealed balance, and the one you are given arrives the same way.',
      'Tomorrow morning, everyone guesses who gave them their present.',
    ],
    hidden: 'Who gives to whom, and how much. Each person knows only the name of the person they give to.',
    random: 'Who gives to whom is shuffled at random by the Moon Well. The other seven people’s gifts and guesses are random too.',
    time: 'The shuffle takes four steps on the network, and the game has two sittings: tonight, and tomorrow morning. Each step takes about 20 to 30 seconds, so allow 10 to 15 minutes in all.',
  },
};

/** The Gift Ring's second sitting, on Midwinter morning. */
export const MORNING_RULES: GameRules = {
  goal: 'Guess who gave you your present.',
  steps: [
    'Open your present to see how many coins are inside.',
    'Choose the person you think gave it to you. Everyone else guesses too.',
    'The circle is revealed, one person at a time.',
    'If your guess is right, you get a point. If someone cannot guess you, you get a point too.',
  ],
  hidden: 'Everyone’s guesses, until the whole circle has been revealed.',
    random: 'The other seven people’s guesses are random.',
    time: 'Revealing the circle takes several steps on the network, about 20 to 30 seconds each. Allow about 5 minutes.',
};
