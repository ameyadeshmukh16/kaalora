/*
 * KAALORA shim over Swiss Ephemeris 2.10.03 (AGPL-3.0).
 *
 * Flat C ABI for the WebAssembly build: scalar arguments in, results written to caller-owned
 * double buffers, error text to a caller-owned 256-byte buffer. No structs cross the boundary,
 * and no Swiss Ephemeris state is hidden here: the TypeScript adapter (src/ephemeris/swe.ts)
 * is the only caller.
 */
#include <emscripten/emscripten.h>
#include "swisseph/swephexp.h"

/* Writes the library version (e.g. "2.10.03") into out (at least 256 bytes). */
EMSCRIPTEN_KEEPALIVE void k_version(char *out) { swe_version(out); }

EMSCRIPTEN_KEEPALIVE void k_set_ephe_path(const char *path) { swe_set_ephe_path(path); }

EMSCRIPTEN_KEEPALIVE void k_set_sid_mode(int sid_mode) { swe_set_sid_mode(sid_mode, 0, 0); }

EMSCRIPTEN_KEEPALIVE void k_close(void) { swe_close(); }

/* xx[6]: lon, lat, dist, lon speed, lat speed, dist speed. Returns the flags actually used, or < 0. */
EMSCRIPTEN_KEEPALIVE int k_calc_ut(double jd_ut, int ipl, int iflag, double *xx, char *serr) {
  return swe_calc_ut(jd_ut, ipl, iflag, xx, serr);
}

/* Same as k_calc_ut but on a TT (ephemeris time) Julian day; used for the JPL conformance test. */
EMSCRIPTEN_KEEPALIVE int k_calc_tt(double jd_tt, int ipl, int iflag, double *xx, char *serr) {
  return swe_calc(jd_tt, ipl, iflag, xx, serr);
}

/* tret[0] receives the event time (UT). Returns 0 on success, -2 if the body is circumpolar, -1 on error. */
EMSCRIPTEN_KEEPALIVE int k_rise_trans(double jd_ut, int ipl, int epheflag, int rsmi, double lon_deg,
                                      double lat_deg, double alt_m, double atpress_hpa, double attemp_c,
                                      double *tret, char *serr) {
  double geopos[3] = {lon_deg, lat_deg, alt_m};
  return swe_rise_trans(jd_ut, ipl, NULL, epheflag, rsmi, geopos, atpress_hpa, attemp_c, tret, serr);
}

/* cusps[13] (1-based), ascmc[10] (ascmc[0] = ascendant). Returns 0 or ERR. */
EMSCRIPTEN_KEEPALIVE int k_houses_ex(double jd_ut, int iflag, double lat_deg, double lon_deg, int hsys,
                                     double *cusps, double *ascmc) {
  return swe_houses_ex(jd_ut, iflag, lat_deg, lon_deg, hsys, cusps, ascmc);
}

/* Delta T in days, consistent with the ephemeris selected by iflag. */
EMSCRIPTEN_KEEPALIVE double k_deltat_ex(double jd_ut, int iflag, char *serr) {
  return swe_deltat_ex(jd_ut, iflag, serr);
}

/* daya[0] receives the ayanamsha in degrees. Returns the flags used, or < 0. */
EMSCRIPTEN_KEEPALIVE int k_get_ayanamsa_ex_ut(double jd_ut, int iflag, double *daya, char *serr) {
  return swe_get_ayanamsa_ex_ut(jd_ut, iflag, daya, serr);
}
