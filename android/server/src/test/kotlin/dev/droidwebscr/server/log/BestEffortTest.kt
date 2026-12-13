package dev.droidwebscr.server.log

import java.lang.reflect.InvocationTargetException
import kotlin.test.Test
import kotlin.test.assertFailsWith
import kotlin.test.assertSame
import kotlin.test.assertTrue

class BestEffortTest {
    @Test
    fun `propagates fatal errors from reflected methods`() {
        val failure = LinkageError()
        val thrown = assertFailsWith<LinkageError> {
            bestEffort("test") { throw InvocationTargetException(failure) }
        }
        assertSame(failure, thrown)
    }

    @Test
    fun `restores interruption after a reflected operation is interrupted`() {
        try {
            bestEffort("test") { throw InvocationTargetException(InterruptedException()) }
            assertTrue(Thread.currentThread().isInterrupted)
        } finally {
            Thread.interrupted()
        }
    }
}
