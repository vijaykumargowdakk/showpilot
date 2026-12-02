// The showcase at 9:16, for Shorts, Reels, TikTok and LinkedIn: the same chapters, recorded at desktop size and framed
// with the vertical-desktop layout. npx showpilot record showcase-vertical && npx showpilot render showcase-vertical
import { cut } from 'showpilot';
import { chapters, showcase } from './showcase';

export default cut({ id: 'showcase-vertical', ...showcase, layout: 'vertical-desktop', chapters });
