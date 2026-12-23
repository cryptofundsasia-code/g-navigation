#include "gnav.h"
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    gn_session *s = gn_create(42);
    if (!s) return EXIT_FAILURE;
    const int route[][8] = {
        {GN_START}, {GN_UPDATE,1,GN_LEFT,160,920,180,36,50},
        {GN_UPDATE,1,GN_LEFT,45,805,162,40,30}, {GN_PAUSE}, {GN_RESUME},
        {GN_UPDATE,2,GN_RIGHT,24,80,18,15,30}, {GN_ARRIVE}, {GN_STOP}
    };
    for (size_t i = 0; i < sizeof route / sizeof *route; i++) {
        const int *p = route[i];
        if (gn_apply(s,(int32_t)i+1,p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7])) {
            gn_destroy(s);
            return EXIT_FAILURE;
        }
        puts(gn_frame(s));
    }
    gn_destroy(s);
    return EXIT_SUCCESS;
}
