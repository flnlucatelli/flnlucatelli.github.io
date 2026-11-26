import kotlin.math.abs

interface Objeto {
    var posicaoX: Int
    var posicaoY: Int
}

interface Diagonais : Objeto {
    fun emDiagonal(x: Int, y: Int): Boolean {
        val dx = abs(x - posicaoX)
        val dy = abs(y - posicaoY)
        return dx == dy && dx > 0
    }
}

interface Torrelike : Objeto {
    fun emLinhaReta(x: Int, y: Int): Boolean {
        return (x == posicaoX && y != posicaoY) ||
               (y == posicaoY && x != posicaoX)
    }
}

enum class Cor { BRANCA, PRETA }

abstract class Peca(
    override var posicaoX: Int,
    override var posicaoY: Int,
    val cor: Cor
) : Objeto {
    abstract fun aceitaTrajeto(x: Int, y: Int): Boolean
}

class Rainha(x: Int, y: Int, cor: Cor) : Peca(x, y, cor), Diagonais, Torrelike {
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        return emDiagonal(x, y) || emLinhaReta(x, y)
    }
}

class Torre(x: Int, y: Int, cor: Cor) : Peca(x, y, cor), Torrelike {
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        return emLinhaReta(x, y)
    }
}

class Bispo(x: Int, y: Int, cor: Cor) : Peca(x, y, cor), Diagonais {
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        return emDiagonal(x, y)
    }
}

fun main() {
    // Três experiências independentes, todas com origem em d4.
    val pecas: List<Peca> = listOf(
        Rainha(4, 4, Cor.BRANCA),
        Torre(4, 4, Cor.BRANCA),
        Bispo(4, 4, Cor.BRANCA)
    )
    for (peca in pecas) {
        println(peca.aceitaTrajeto(6, 6))
    }
}
