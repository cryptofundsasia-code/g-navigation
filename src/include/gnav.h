#ifndef GNAV_H
#define GNAV_H
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif

typedef struct gn_session gn_session;
enum gn_event { GN_START=1, GN_UPDATE, GN_PAUSE, GN_RESUME, GN_ARRIVE, GN_STOP };
enum gn_turn { GN_STRAIGHT, GN_LEFT, GN_RIGHT, GN_KEEP_LEFT, GN_KEEP_RIGHT,
               GN_UTURN, GN_ROUNDABOUT, GN_MERGE, GN_EXIT };
enum gn_result { GN_OK, GN_INVALID, GN_STALE, GN_BAD_STATE };
/* One owner per session. Use a new positive ID for each trip. */
gn_session *gn_create(int32_t id);
void gn_destroy(gn_session *s);
/* Increasing seq. Update fields: step ID, maneuver, meters to turn,
   remaining route meters, ETA in seconds, speed and limit in km/h (0 unknown).
   Control events ignore fields after event. Failure leaves state unchanged. */
int gn_apply(gn_session *s, int32_t seq, int event, int32_t step, int turn,
             int32_t meters, int32_t remaining, int32_t eta, int speed, int limit);
/* Borrowed ASCII JSON until next successful apply or destroy. NULL before start. */
const char *gn_frame(const gn_session *s);
/* Great-circle distance in meters, -1 for invalid coordinates. */
double gn_distance(double lat1, double lon1, double lat2, double lon2);
#ifdef __cplusplus
}
#endif
#endif
