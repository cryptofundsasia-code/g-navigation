package org.gnav

import java.io.Closeable

class Trip(id: Int) : Closeable {
    companion object { init { System.loadLibrary("gnav") } }
    enum class Event(val code: Int) { START(1), UPDATE(2), PAUSE(3), RESUME(4), ARRIVE(5), STOP(6) }
    enum class Turn(val code: Int) {
        STRAIGHT(0), LEFT(1), RIGHT(2), KEEP_LEFT(3), KEEP_RIGHT(4),
        UTURN(5), ROUNDABOUT(6), MERGE(7), EXIT(8)
    }
    private external fun openNative(id: Int): Long
    private external fun closeNative(handle: Long)
    private external fun applyNative(handle: Long, seq: Int, event: Int, step: Int,
        turn: Int, meters: Int, remaining: Int, eta: Int, speed: Int, limit: Int): String

    private var handle = openNative(id).also { require(it != 0L) }

    @Synchronized fun send(seq: Int, event: Event, step: Int = 0, turn: Turn = Turn.STRAIGHT,
        meters: Int = 0, remaining: Int = 0, eta: Int = 0, speed: Int = 0, limit: Int = 0): String {
        check(handle != 0L)
        return applyNative(handle, seq, event.code, step, turn.code, meters, remaining, eta, speed, limit)
    }

    @Synchronized override fun close() {
        closeNative(handle)
        handle = 0L
    }
}
