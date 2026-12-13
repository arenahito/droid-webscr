package dev.droidwebscr.server.input

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs

class OptionalMotionSetterTest {
    @Test
    fun `reports a missing Android setter only once per stream`() {
        val warnings = mutableListOf<Throwable>()
        val setter = OptionalMotionSetter(Event::class.java, "setDisplayId") { _, error -> warnings.add(error) }
        repeat(100) { setter.applyTo(Event(), it) }
        assertIs<NoSuchMethodException>(warnings.single())
    }

    @Test
    fun `applies the latest value to each new motion event`() {
        val setter = OptionalMotionSetter(Event::class.java, "setActionButton")
        val events = List(3) { Event() }
        events.forEachIndexed { index, event -> setter.applyTo(event, index + 1) }
        assertEquals(listOf(1, 2, 3), events.map { it.actionButton })
    }

    @Test
    fun `retries after a rejected value without flooding the log`() {
        val warnings = mutableListOf<Throwable>()
        val setter = OptionalMotionSetter(Event::class.java, "setActionButton") { _, error -> warnings.add(error) }
        val event = Event()
        repeat(5) { setter.applyTo(event, -1) }
        setter.applyTo(event, 2)
        assertIs<IllegalArgumentException>(warnings.single())
        assertEquals(2, event.actionButton)
    }

    class Event {
        var actionButton = 0
            set(value) {
                require(value >= 0)
                field = value
            }
    }
}
