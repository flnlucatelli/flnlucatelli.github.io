interface Objeto {
    var posicaoX: Int
    var posicaoY: Int
}

class Rainha(
    override var posicaoX: Int,
    override var posicaoY: Int
) : Objeto

fun casaDe(objeto: Objeto): String {
    return "(${objeto.posicaoX}, ${objeto.posicaoY})"
}

fun main() {
    val rainha = Rainha(4, 1)
    println(casaDe(rainha))
}
