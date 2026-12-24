/**
 * Types for the Emscripten module built by native/build.sh. Function names and signatures
 * mirror native/kaalora_shim.c; pointers are byte offsets into the WASM heap.
 */
export interface SwissEphModule {
  _malloc(bytes: number): number;
  _free(ptr: number): void;
  _k_version(outPtr: number): void;
  _k_set_ephe_path(pathPtr: number): void;
  _k_set_sid_mode(sidMode: number): void;
  _k_close(): void;
  _k_calc_ut(jdUt: number, body: number, flags: number, xxPtr: number, serrPtr: number): number;
  _k_calc_tt(jdTt: number, body: number, flags: number, xxPtr: number, serrPtr: number): number;
  _k_rise_trans(
    jdUt: number,
    body: number,
    epheFlags: number,
    rsmi: number,
    lonDeg: number,
    latDeg: number,
    altM: number,
    atPressHpa: number,
    atTempC: number,
    tretPtr: number,
    serrPtr: number,
  ): number;
  _k_houses_ex(
    jdUt: number,
    flags: number,
    latDeg: number,
    lonDeg: number,
    houseSystem: number,
    cuspsPtr: number,
    ascmcPtr: number,
  ): number;
  _k_deltat_ex(jdUt: number, flags: number, serrPtr: number): number;
  _k_get_ayanamsa_ex_ut(jdUt: number, flags: number, dayaPtr: number, serrPtr: number): number;
  HEAPF64: Float64Array;
  HEAPU8: Uint8Array;
  UTF8ToString(ptr: number): string;
  stringToUTF8(text: string, ptr: number, maxBytes: number): void;
  FS: {
    mkdir(path: string): void;
    writeFile(path: string, data: Uint8Array): void;
    analyzePath(path: string): { exists: boolean };
  };
}

export interface SwissEphModuleOptions {
  wasmBinary?: ArrayBuffer | Uint8Array;
  locateFile?: (path: string, prefix: string) => string;
}

declare function createSwissEph(options?: SwissEphModuleOptions): Promise<SwissEphModule>;
export default createSwissEph;
