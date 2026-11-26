import kotlin.math.abs

enum class Cor {
    BRANCA, PRETA;

    fun oposta(): Cor {
        return if (this == BRANCA) PRETA else BRANCA
    }
}

abstract class Peca(
    override var posicaoX: Int,
    override var posicaoY: Int,
    val cor: Cor
) : Objeto {
    abstract val letra: Char
    abstract fun aceitaTrajeto(x: Int, y: Int): Boolean
}

class Rainha(x: Int, y: Int, cor: Cor) : Peca(x, y, cor), Diagonais, Torrelike {
    override val letra = 'D' // D de dama. A letra R fica para o rei.
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        return emDiagonal(x, y) || emLinhaReta(x, y)
    }
}

class Bispo(x: Int, y: Int, cor: Cor) : Peca(x, y, cor), Diagonais {
    override val letra = 'B'
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        return emDiagonal(x, y)
    }
}

class Torre(x: Int, y: Int, cor: Cor) : Peca(x, y, cor), Torrelike {
    override val letra = 'T'
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        return emLinhaReta(x, y)
    }
}

class Cavalo(x: Int, y: Int, cor: Cor) : Peca(x, y, cor) {
    override val letra = 'C'
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        val dx = abs(x - posicaoX)
        val dy = abs(y - posicaoY)
        return (dx == 1 && dy == 2) || (dx == 2 && dy == 1)
    }
}

class Rei(x: Int, y: Int, cor: Cor) : Peca(x, y, cor) {
    override val letra = 'R'
    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        val dx = abs(x - posicaoX)
        val dy = abs(y - posicaoY)
        return dx <= 1 && dy <= 1 && (dx + dy > 0)
    }
}

class Peao(x: Int, y: Int, cor: Cor) : Peca(x, y, cor) {
    override val letra = 'P'
    val sentido = if (cor == Cor.BRANCA) 1 else -1

    override fun aceitaTrajeto(x: Int, y: Int): Boolean {
        val dx = abs(x - posicaoX)
        val dy = y - posicaoY
        val linhaInicial = if (cor == Cor.BRANCA) 2 else 7
        if (dx == 0 && posicaoY == linhaInicial && dy == 2 * sentido) return true
        return dx <= 1 && dy == sentido
    }
}
