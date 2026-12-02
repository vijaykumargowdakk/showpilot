// The showcase in 4K (3840×2160): recorded at twice the pixel density so text stays sharp. The same chapters as
// `showcase`. npx showpilot record showcase-4k && npx showpilot render showcase-4k
import { cut } from 'showpilot';
import { chapters, showcase } from './showcase';

export default cut({ id: 'showcase-4k', ...showcase, size: '4k', chapters });
