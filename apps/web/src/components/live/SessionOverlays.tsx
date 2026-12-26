import { FriendNotices } from '@/components/friends/FriendNotices';
import { UpdateNotice } from '@/components/UpdateNotice';
import { CutsceneOverlay } from './CutsceneOverlay';
import { DiceWindow } from './DiceWindow';
import { DocumentOverlay } from './DocumentOverlay';
import { GmChangeNotice } from './GmChangeNotice';
import { MusicPlayer } from './MusicPlayer';
import { RollNotice } from './RollNotice';
import { RollRequestNotice } from './RollRequestNotice';
import { SessionNotices } from './SessionNotices';
import { SheetOfferNotice } from './SheetOfferNotice';

/** O que aparece por cima de qualquer tela, no computador e no celular. Não sai na impressão. */
export function SessionOverlays() {
  return (
    <>
      <UpdateNotice />
      <GmChangeNotice />
      <SheetOfferNotice />
      <FriendNotices />
      <CutsceneOverlay />
      <DocumentOverlay />
      <MusicPlayer />
      <RollNotice />
      <DiceWindow />
      <SessionNotices />
      <RollRequestNotice />
    </>
  );
}
