package dev.droidwebscr.server.log

import android.util.Log
import java.lang.reflect.InvocationTargetException

internal fun logServerWarning(message: String, error: Throwable) {
    Log.w("droid-webscr", message, error)
}

internal inline fun bestEffort(
    operation: String,
    logWarning: (String, Throwable) -> Unit = ::logServerWarning,
    action: () -> Unit,
) {
    try {
        action()
    } catch (error: Exception) {
        val cause = (error as? InvocationTargetException)?.targetException ?: error
        when (cause) {
            is InterruptedException -> Thread.currentThread().interrupt()
            is Exception -> logWarning("Failed to $operation.", cause)
            else -> throw cause
        }
    }
}
