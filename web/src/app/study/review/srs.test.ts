// @ts-expect-error node needs the .ts extension; tsc does not allow it
import { selfCheck } from "./srs.ts";

selfCheck();
console.log("srs ok");
