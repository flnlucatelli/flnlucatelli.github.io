import kotlin.math.abs

// Oficina de movimentos. Há três peças de cada cor num tabuleiro de 8 por 8.
// As coordenadas começam em 1. A casa d4 tem coluna 4 e linha 4.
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

class Tabuleiro {
    private val pecas = mutableListOf<Peca>(
        Rainha(4, 1, Cor.BRANCA), Torre(1, 1, Cor.BRANCA), Bispo(3, 1, Cor.BRANCA),
        Rainha(4, 8, Cor.PRETA),  Torre(1, 8, Cor.PRETA),  Bispo(3, 8, Cor.PRETA)
    )
    private var vez = Cor.BRANCA

    // O tipo Peca? permite devolver null quando a casa está vazia.
    fun pecaEm(x: Int, y: Int): Peca? {
        for (peca in pecas) {
            if (peca.posicaoX == x && peca.posicaoY == y) return peca
        }
        return null
    }

    private fun passo(origem: Int, destino: Int): Int {
        if (destino > origem) return 1
        if (destino < origem) return -1
        return 0
    }

    // Só chamamos esta função depois de confirmar a geometria da jogada.
    private fun caminhoLivre(peca: Peca, x: Int, y: Int): Boolean {
        val passoX = passo(peca.posicaoX, x)
        val passoY = passo(peca.posicaoY, y)
        var coluna = peca.posicaoX + passoX
        var linha = peca.posicaoY + passoY
        while (coluna != x || linha != y) {
            if (pecaEm(coluna, linha) != null) return false
            coluna += passoX
            linha += passoY
        }
        return true
    }

    fun mover(origemX: Int, origemY: Int, x: Int, y: Int): String {
        if (origemX !in 1..8 || origemY !in 1..8 || x !in 1..8 || y !in 1..8) {
            return "Casa fora do tabuleiro."
        }
        val peca = pecaEm(origemX, origemY)
        if (peca == null) return "A casa de origem está vazia."
        if (peca.cor != vez) return "É a vez da outra cor."
        if (!peca.aceitaTrajeto(x, y)) return "Esta peça não faz esse movimento."
        val alvo = pecaEm(x, y)
        if (alvo != null && alvo.cor == peca.cor) return "Essa casa tem uma peça da mesma cor."
        if (!caminhoLivre(peca, x, y)) return "Há uma peça no caminho."

        if (alvo != null) pecas.remove(alvo)
        peca.posicaoX = x
        peca.posicaoY = y
        vez = if (vez == Cor.BRANCA) Cor.PRETA else Cor.BRANCA
        if (alvo != null) return "Captura."
        return "Jogada aceite."
    }
}

fun main() {
    val jogo = Tabuleiro()
    println(jogo.mover(4, 1, 2, 1)) // d1 para b1. O bispo branco está em c1.
    println(jogo.mover(4, 1, 4, 4)) // d1 para d4. As brancas ainda têm a vez.
    println(jogo.mover(3, 8, 7, 4)) // c8 para g4. O bispo preto aproxima-se.
    println(jogo.mover(4, 4, 7, 4)) // d4 para g4. Quem fica em g4?
    println(jogo.pecaEm(7, 4) is Rainha)
}
