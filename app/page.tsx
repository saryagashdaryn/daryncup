import SeasonPortal from './season-portal';
import {canManageTournament} from './permissions';
export const dynamic='force-dynamic';
export default async function Page(){return <SeasonPortal canEdit={await canManageTournament()}/>}
