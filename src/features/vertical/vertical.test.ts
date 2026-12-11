import { describe, it } from 'vitest';
import { verticalChecks } from './verticalChecks';
describe('Construção vertical',()=>{for(const check of verticalChecks)it(check.name,check.run);});
