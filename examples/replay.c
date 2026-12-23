/* Pipe normalized, whitespace-separated navigation events to NDJSON. */
#include "gnav.h"
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>

static int parse(char *line, int32_t values[], int count) {
    for (int i=0; i<count; i++) {
        char *end;
        errno=0;
        long n=strtol(line,&end,10);
        if (errno || end==line || n<0 || n>INT32_MAX ||
            (*end && !isspace((unsigned char)*end))) return 0;
        values[i]=(int32_t)n;
        line=end;
    }
    while (isspace((unsigned char)*line)) line++;
    return !*line;
}

int main(int argc, char **argv) {
    int32_t id, v[9];
    if (argc!=2 || !parse(argv[1],&id,1) || !id) {
        fputs("Usage: gnav_replay SESSION_ID < events.txt\n",stderr);
        return 1;
    }
    gn_session *s=gn_create(id);
    if (!s) return 1;
    char line[256];
    unsigned row=0;
    int status=0;
    while (fgets(line,sizeof line,stdin)) {
        row++;
        if ((!strchr(line,'\n') && !feof(stdin)) || !parse(line,v,9)) {
            fprintf(stderr,"Malformed event at row %u\n",row);
            status=1;
            break;
        }
        int rc=gn_apply(s,v[0],v[1],v[2],v[3],v[4],v[5],v[6],v[7],v[8]);
        if (rc) {
            fprintf(stderr,"Row %u rejected, code %d\n",row,rc);
            status=1;
            break;
        }
        if (puts(gn_frame(s))<0 || fflush(stdout)) {status=1;break;}
    }
    gn_destroy(s);
    return status || ferror(stdin);
}
