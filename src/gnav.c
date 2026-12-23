#include "gnav.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

enum phase { READY, ACTIVE, PAUSED, ARRIVED, ENDED };
static const char *const phases[] = {"ready","active","paused","arrived","ended"};
static const char *const turns[] = {"straight","left","right","keep_left",
    "keep_right","uturn","roundabout","merge","exit"};

struct gn_session {
    int32_t id, seq, step, meters, remaining, eta;
    int phase, turn, speed, limit, warned;
    char json[512];
};

gn_session *gn_create(int32_t id) {
    if (id <= 0) return NULL;
    gn_session *s = calloc(1, sizeof *s);
    if (s) s->id = id;
    return s;
}

void gn_destroy(gn_session *s) { free(s); }

const char *gn_frame(const gn_session *s) {
    return s && s->seq ? s->json : NULL;
}

int gn_apply(gn_session *s, int32_t seq, int event, int32_t step, int turn,
             int32_t meters, int32_t remaining, int32_t eta, int speed, int limit) {
    if (!s || seq <= 0) return GN_INVALID;
    if (seq <= s->seq) return GN_STALE;
    gn_session n = *s;
    int buzz = 0;
    switch (event) {
    case GN_START:
        if (s->phase != READY) return GN_BAD_STATE;
        n.phase = ACTIVE;
        break;
    case GN_UPDATE:
        if (s->phase != ACTIVE) return GN_BAD_STATE;
        if (step <= 0 || turn < 0 || turn > GN_EXIT || meters < 0 ||
            remaining < meters || eta < 0 || speed < 0 || speed > 999 ||
            limit < 0 || limit > 999) return GN_INVALID;
        if (step < s->step) return GN_STALE;
        if (step == s->step && turn != s->turn) return GN_INVALID;
        if (step != s->step) n.warned = 0;
        n.step = step;
        n.turn = turn;
        n.meters = meters;
        n.remaining = remaining;
        n.eta = eta;
        n.speed = speed;
        n.limit = limit;
        /* Five seconds' lead, with a 30 m minimum. */
        if (!n.warned && turn != GN_STRAIGHT &&
            (meters <= 30 || meters <= speed * 50 / 36)) {
            buzz = n.warned = 1;
        }
        break;
    case GN_PAUSE:
        if (s->phase != ACTIVE) return GN_BAD_STATE;
        n.phase = PAUSED;
        break;
    case GN_RESUME:
        if (s->phase != PAUSED) return GN_BAD_STATE;
        n.phase = ACTIVE;
        break;
    case GN_ARRIVE:
        if (s->phase != ACTIVE) return GN_BAD_STATE;
        n.phase = ARRIVED;
        buzz = 1;
        break;
    case GN_STOP:
        if (s->phase == READY || s->phase == ENDED) return GN_BAD_STATE;
        n.phase = ENDED;
        break;
    default: return GN_INVALID;
    }
    if (event != GN_UPDATE) n.speed = 0;
    if (n.phase == ARRIVED || n.phase == ENDED) {
        n.step = n.meters = n.remaining = n.eta = n.limit = 0;
    }
    n.seq = seq;
    int len = snprintf(n.json, sizeof n.json,
        "{\"v\":1,\"session\":%ld,\"seq\":%ld,\"state\":\"%s\","
        "\"step\":%ld,\"turn\":\"%s\",\"meters\":%ld,\"remaining\":%ld,"
        "\"eta\":%ld,\"speed\":%d,\"limit\":%d,\"overspeed\":%s,\"buzz\":%s}",
        (long)n.id, (long)n.seq, phases[n.phase], (long)n.step,
        n.step ? turns[n.turn] : "none", (long)n.meters, (long)n.remaining,
        (long)n.eta, n.speed, n.limit, n.limit && n.speed > n.limit ? "true":"false",
        buzz ? "true":"false");
    if (len < 0 || (size_t)len >= sizeof n.json) return GN_INVALID;
    *s = n;
    return GN_OK;
}

double gn_distance(double a, double b, double c, double d) {
    if (!(fabs(a)<=90 && fabs(c)<=90 && fabs(b)<=180 && fabs(d)<=180)) return -1;
    const double rad = 0.017453292519943295;
    double x = sin((c-a)*rad/2), y = sin((d-b)*rad/2);
    double h = x*x + cos(a*rad)*cos(c*rad)*y*y;
    return 12742017.6 * asin(sqrt(fmin(1.0, h)));
}
