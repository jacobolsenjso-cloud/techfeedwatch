// Filerne fra /tools/claude-md-templates/ som rigtige filer, så download virker uden JavaScript.
import { SKABELONER } from '../../lib/skabeloner.mjs';
const tekster = import.meta.glob('../../skabeloner/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export const getStaticPaths = () => SKABELONER.map((s) => ({ params: { id: s.id }, props: { tekst: tekster[`../../skabeloner/${s.id}.md`].replace(/\r\n/g, '\n') } }));
export const GET = ({ props }: { props: { tekst: string } }) => new Response(props.tekst, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
