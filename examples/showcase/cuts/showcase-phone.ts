// The showcase at 9:16 with the app recorded at phone size, so it shows its mobile layout, in a phone frame. The same
// chapters as `showcase`. npx showpilot record showcase-phone && npx showpilot render showcase-phone
import { cut } from 'showpilot';
import { chapters, showcase } from './showcase';

export default cut({ id: 'showcase-phone', ...showcase, layout: 'vertical-phone', chapters });
