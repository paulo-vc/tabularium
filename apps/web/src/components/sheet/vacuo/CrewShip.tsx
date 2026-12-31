import type { CompiledTemplate, SheetValues } from '@tabula/domain';
import { CrewDetector } from './Detector';
import type { Look } from './look';
import { listOf, textOf } from './rules';
import { ShipDeck } from './ShipDeck';
import { isShipField, useCrewShip } from './use-crew-ship';
import type { TestRequest } from './VacuoDialogs';

/** A nave da campanha dentro da ficha de um jogador. */
export function CrewShip({
  campaignId,
  theme,
  compiled,
  sheet,
  newItemId,
  say,
  onTest,
}: {
  campaignId: string;
  theme: Look;
  compiled: CompiledTemplate;
  /** A ficha de quem abriu: a nave dela pode virar a da campanha. */
  sheet: SheetValues;
  newItemId: () => string;
  say: (label: string, text: string) => void;
  onTest: (request: TestRequest) => void;
}) {
  const ship = useCrewShip(campaignId, compiled);
  if (!ship.ready) return null;
  const own = textOf(sheet, 'nave_nome') !== '' || listOf(sheet, 'nave_comodos').length > 0;
  return (
    <ShipDeck
      theme={theme}
      compiled={compiled}
      values={ship.values}
      crew={ship.crew}
      canShape
      onChange={ship.onChange}
      onMoveCrew={ship.moveCrew}
      newItemId={newItemId}
      say={say}
      onTest={onTest}
      intro={
        <div className="vc-faixa vc-calma vc-todo">
          <b>Nave da campanha.</b>
          <span>É a mesma para toda a tripulação, e o que um muda os outros veem.</span>
          {ship.fresh && own && (
            <button
              type="button"
              className="vc-bt"
              onClick={() =>
                ship.apply(
                  Object.fromEntries(Object.entries(sheet).filter(([id]) => isShipField(id))),
                )
              }
            >
              Trazer a nave desta ficha
            </button>
          )}
        </div>
      }
    >
      {ship.values.detector_ligado === true && <CrewDetector values={ship.values} />}
    </ShipDeck>
  );
}
