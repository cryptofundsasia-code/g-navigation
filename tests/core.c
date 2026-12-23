#ifdef NDEBUG
#undef NDEBUG
#endif
#include <assert.h>
#include <math.h>
#include <string.h>
#include "gnav.h"

#define control(q,e) gn_apply(s,q,e,0,0,0,0,0,0,0)
#define update(q,k,m) gn_apply(s,q,GN_UPDATE,k,GN_LEFT,m,1000,200,72,60)
#define has(t) (strstr(gn_frame(s),t)!=NULL)
int main(void) {
    assert(gn_create(0)==NULL);
    gn_session *s = gn_create(1);
    assert(s && !gn_frame(s));
    assert(update(1,1,50)==GN_BAD_STATE);
    assert(control(1,GN_START)==GN_OK);
    assert(control(2,GN_START)==GN_BAD_STATE);
    assert(update(2,1,101)==GN_OK && has("\"buzz\":false"));
    assert(update(3,1,100)==GN_OK && has("\"buzz\":true") && has("\"overspeed\":true"));
    char saved[512];
    strcpy(saved,gn_frame(s));
    assert(update(3,1,80)==GN_STALE);
    assert(update(2,1,70)==GN_STALE);
    assert(update(4,1,-1)==GN_INVALID);
    assert(update(4,1,1001)==GN_INVALID);
    assert(!strcmp(saved,gn_frame(s)));
    assert(control(4,GN_PAUSE)==GN_OK && has("paused") && has("\"overspeed\":false"));
    assert(update(5,1,40)==GN_BAD_STATE);
    assert(control(5,GN_RESUME)==GN_OK);
    assert(update(6,1,25)==GN_OK && has("\"buzz\":false"));
    assert(update(7,2,25)==GN_OK && has("\"buzz\":true"));
    assert(update(8,1,10)==GN_STALE);
    assert(gn_apply(s,8,GN_UPDATE,3,GN_STRAIGHT,5,5,1,50,0)==GN_OK);
    assert(has("\"buzz\":false") && has("\"overspeed\":false"));
    assert(control(9,GN_ARRIVE)==GN_OK && has("arrived") && has("\"remaining\":0"));
    assert(update(10,3,2)==GN_BAD_STATE);
    assert(control(10,GN_STOP)==GN_OK && has("ended"));
    assert(control(11,GN_RESUME)==GN_BAD_STATE);
    gn_destroy(s);
    assert(gn_distance(0,0,0,0)==0);
    assert(fabs(gn_distance(0,179.5,0,-179.5)-111195)<1);
    assert(gn_distance(91,0,0,0)==-1 && gn_distance(NAN,0,0,0)==-1);
    return 0;
}
