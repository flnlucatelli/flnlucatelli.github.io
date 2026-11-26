import kotlin.math.abs

interface Objeto {
    var posicaoX: Int
    var posicaoY: Int
}

enum class Cor { BRANCA, PRETA }

abstract class Peca(
    override var posicaoX: Int,
    override var posicaoY: Int,
    val cor: Cor
) : Objeto {
    abstract fun aceitaTrajeto(x: Int, y: Int): Boolean
}

class Cavalo(x: Int, y: Int, cor: Cor) : Peca(x, y, cor) {
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        val dx = abs(x - posicaoX)
        val dy = abs(y - posicaoY)
        // Complete a regra para aceitar também duas colunas e uma linha.
        return dx == 1 && dy == 2
    }
}

fun main() {
    val cavalo = Cavalo(4, 4, Cor.BRANCA) // d4
    println(cavalo.aceitaTrajeto(5, 6))   // e6
    println(cavalo.aceitaTrajeto(6, 5))   // f5
    println(cavalo.aceitaTrajeto(2, 3))   // b3
    println(cavalo.aceitaTrajeto(6, 6))   // f6
    println(cavalo.aceitaTrajeto(4, 4))   // d4
}
