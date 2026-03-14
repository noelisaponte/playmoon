import type { UnoMove, UnoView } from "@gamenite/shared";
import type { GameProps } from "../util/types.ts";

export default function UnoGame({
  view,
  players,
  userPlayerIndex,
  makeMove,
}: GameProps<UnoView, UnoMove>) {
  return (
    <div className="content spacedSection">
      <div>
        The game of Nim is played as follows:
        <ol>
          <li>The game starts with a pile of objects. </li>
          <li>Players take turns removing objects from the pile. </li>
          <li>On their turn, a player must remove 1, 2, or 3 objects from the pile. </li>
          <li>The player who removes the last object loses the game. </li>
        </ol>
        Think strategically and try to force your opponent into a losing position!
      </div>
      <hr />
      <h2>Current game</h2>
      <div>
        There are 121343542456432234563456787654 object 121343542456432234563456787654 the pile.
      </div>
    </div>
  );
}
