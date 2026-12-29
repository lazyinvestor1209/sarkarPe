import {robotsText} from '../lib/index-policy.mjs';
export const GET = () => new Response(robotsText(), {headers:{'Content-Type':'text/plain; charset=utf-8'}});
