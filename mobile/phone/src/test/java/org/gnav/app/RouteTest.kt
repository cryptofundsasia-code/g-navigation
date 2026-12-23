package org.gnav.app

import org.junit.Test
import org.junit.Assert.*
import java.io.File
import org.json.*

class RouteTest {
    @Test fun demo() {
        val doc = JSONObject(File("src/main/assets/demo.json").readText())
        doc.put("lines",JSONArray("[[0,0,0,100,100],[1,8000,8000,8010,8010]]"))
        val route = Route(doc.toString())
        assertTrue(route.demo)
        assertEquals(3,route.steps.size)
        assertEquals(0.0,route.match(106.69581,10.77978,0.0).second,0.01)
        assertTrue(route.match(106.0,10.0,0.0).second>45)
        assertTrue(route.total>1000)
        assertEquals(5,route.background(0.0).length())
        assertEquals(0,route.strip(0.0).getInt(0))
        assertEquals(0,route.strip(0.0).getInt(1))
    }
    @Test(expected = IllegalArgumentException::class)
    fun rejectShort() { Route("""{"v":1,"duration":10,"points":[[0,0]]}""") }
}
