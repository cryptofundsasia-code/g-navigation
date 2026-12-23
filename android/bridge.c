#include <jni.h>
#include "gnav.h"
#define SESSION ((gn_session *)(intptr_t)handle)

JNIEXPORT jlong JNICALL Java_org_gnav_Trip_openNative(JNIEnv *env, jobject obj, jint id) {
    (void)env; (void)obj;
    return (jlong)(intptr_t)gn_create(id);
}
JNIEXPORT void JNICALL Java_org_gnav_Trip_closeNative(JNIEnv *env, jobject obj, jlong handle) {
    (void)env; (void)obj;
    gn_destroy(SESSION);
}
JNIEXPORT jstring JNICALL Java_org_gnav_Trip_applyNative(JNIEnv *env, jobject obj,
        jlong handle, jint seq, jint event, jint step, jint turn, jint meters,
        jint remaining, jint eta, jint speed, jint limit) {
    (void)obj;
    int rc = gn_apply(SESSION,seq,event,step,turn,meters,remaining,eta,speed,limit);
    if (rc) {
        jclass error = (*env)->FindClass(env,"java/lang/IllegalArgumentException");
        if (error) (*env)->ThrowNew(env,error,rc == GN_STALE ? "Stale event" :
            rc == GN_BAD_STATE ? "Invalid transition" : "Invalid data");
        return NULL;
    }
    return (*env)->NewStringUTF(env,gn_frame(SESSION));
}
