package kz.systm.zpass.nativeapp

import kz.systm.zpass.nativeapp.data.OfferParser
import kz.systm.zpass.nativeapp.ui.Link
import kz.systm.zpass.nativeapp.ui.parseLink
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ParserTest {
    @Test fun passMetaFromRscPayload() {
        val html = """x self.__next_f.push([1,"{\"meta\":{\"offerId\":\"87ad2abebc355be0c986b2c2ea1deeac\",\"type\":\"event\",\"title\":\"Zcash Almaty Meetup\",\"when\":\"27 декабря, 19:00\"}}"])"""
        assertEquals("Zcash Almaty Meetup" to "27 декабря, 19:00", OfferParser.passMeta(html))
    }

    @Test fun offerFromPage() {
        val html = """<main><h1 class="x">Zcash Almaty Meetup</h1><dl><dt>Когда</dt><dd>Воскресенье, 27 декабря, 19:00</dd><dt>Где</dt><dd>SmArt.Point, Almaty</dd></dl>
            <p>An evening meetup about private payments on Zcash. Entry by anonymous pass.</p><span>≈</span> <span>0.0158</span> <span>ZEC</span><span>5 000 ₸</span>
            <p>Осталось 42 из 50</p><script>{\"offerId\":\"87ad2abebc355be0c986b2c2ea1deeac\",\"label\":\"Купить билет\"}</script></main>"""
        val o = OfferParser.parse("demo-meetup", html)!!
        assertEquals("87ad2abebc355be0c986b2c2ea1deeac", o.id)
        assertEquals("Zcash Almaty Meetup", o.title)
        assertEquals("SmArt.Point, Almaty", o.venue)
        assertEquals("0.0158", o.priceZec)
        assertEquals("5 000 ₸", o.priceKzt)
        assertEquals(42, o.seatsLeft)
        assertEquals(50, o.capacity)
    }

    @Test fun links() {
        assertEquals(Link.Event("demo-meetup"), parseLink("https://zpass.systm.kz/o/demo-meetup"))
        assertEquals(Link.Event("demo-meetup"), parseLink("zpass://o/demo-meetup"))
        assertEquals(Link.Challenge("abcdef0123"), parseLink("https://zpass.systm.kz/c/abcdef0123"))
        assertEquals(true, parseLink("https://zpass.systm.kz/p/0123456789abcdef0123456789abcdef#k=AAAA&o=x") is Link.Backup)
        assertNull(parseLink("hello world"))
    }
}
