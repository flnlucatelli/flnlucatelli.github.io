// Xadrez em Kotlin. As experiências em main encontram-se no fim do ficheiro.

import kotlin.math.abs

// a1 = (1, 1), b1 = (2, 1), a2 = (1, 2), ..., h8 = (8, 8).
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
        val horizontal = y == posicaoY && x != posicaoX
        val vertical = x == posicaoX && y != posicaoY
        return horizontal || vertical
    }
}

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

// Um lance recorda a posição inicial para podermos experimentar a jogada e desfazê-la.
class Lance(
    val peca: Peca,
    val x: Int,
    val y: Int,
    val captura: Peca? = null,
    val torre: Torre? = null
) {
    val xInicial = peca.posicaoX
    val yInicial = peca.posicaoY

    fun aplicar(pecas: MutableList<Peca>) {
        if (captura != null) pecas.remove(captura)
        peca.posicaoX = x
        peca.posicaoY = y
        if (torre != null) torre.posicaoX = if (x == 7) 6 else 4
    }

    fun desfazer(pecas: MutableList<Peca>) {
        peca.posicaoX = xInicial
        peca.posicaoY = yInicial
        // No roque, a torre partiu de h (8) ou de a (1).
        if (torre != null) torre.posicaoX = if (x == 7) 8 else 1
        if (captura != null) pecas.add(captura)
    }
}

class Regras(private val pecas: MutableList<Peca>) {
    private val jaMoveram = mutableListOf<Peca>()
    private var peaoQueAvancouDuas: Peao? = null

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

    // Usar apenas depois de verificar a geometria: linha, coluna ou diagonal.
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

    private fun casaAtacada(x: Int, y: Int, atacante: Cor): Boolean {
        for (peca in pecas) {
            if (peca.cor != atacante) continue
            if (peca is Peao) {
                if (abs(x - peca.posicaoX) == 1 && y - peca.posicaoY == peca.sentido) return true
            } else if (peca.aceitaTrajeto(x, y)) {
                if (peca is Cavalo || caminhoLivre(peca, x, y)) return true
            }
        }
        return false
    }

    fun emXeque(cor: Cor): Boolean {
        for (peca in pecas) {
            if (peca is Rei && peca.cor == cor) {
                return casaAtacada(peca.posicaoX, peca.posicaoY, cor.oposta())
            }
        }
        return false
    }

    private fun prepararRoque(rei: Rei, x: Int, y: Int): Lance? {
        val linhaInicial = if (rei.cor == Cor.BRANCA) 1 else 8
        if (rei.posicaoX != 5 || rei.posicaoY != linhaInicial || y != linhaInicial) return null
        if (x != 3 && x != 7) return null
        val colunaTorre = if (x == 7) 8 else 1
        val torre = pecaEm(colunaTorre, y)
        if (torre !is Torre || torre.cor != rei.cor) return null
        if (rei in jaMoveram || torre in jaMoveram) return null
        if (!caminhoLivre(rei, colunaTorre, y) || emXeque(rei.cor)) return null
        val meio = if (x == 7) 6 else 4
        if (casaAtacada(meio, y, rei.cor.oposta())) return null
        return Lance(rei, x, y, torre = torre)
    }

    // Primeiro verifica o trajeto e a ocupação das casas.
    private fun prepararLance(peca: Peca, x: Int, y: Int): Lance? {
        val alvo = pecaEm(x, y)
        if (alvo != null && alvo.cor == peca.cor) return null
        if (alvo is Rei) return null
        if (peca is Rei && abs(x - peca.posicaoX) == 2) return prepararRoque(peca, x, y)
        if (!peca.aceitaTrajeto(x, y)) return null
        if (peca !is Cavalo && !caminhoLivre(peca, x, y)) return null

        if (peca is Peao) {
            if (x == peca.posicaoX && alvo != null) return null
            if (x != peca.posicaoX && alvo == null) {
                // Captura en passant: o peão adversário avançou duas casas no último lance.
                val vizinho = pecaEm(x, peca.posicaoY)
                if (vizinho !is Peao || vizinho.cor == peca.cor || vizinho != peaoQueAvancouDuas) return null
                return Lance(peca, x, y, captura = vizinho)
            }
        }
        return Lance(peca, x, y, captura = alvo)
    }

    // Depois experimenta a jogada e verifica a segurança do próprio rei.
    fun lanceLegal(peca: Peca, x: Int, y: Int): Lance? {
        val lance = prepararLance(peca, x, y)
        if (lance == null) return null
        lance.aplicar(pecas)
        val deixaReiEmXeque = emXeque(peca.cor)
        lance.desfazer(pecas)
        return if (deixaReiEmXeque) null else lance
    }

    fun haJogadaLegal(cor: Cor): Boolean {
        // A simulação de uma captura pode retirar e repor peças na lista principal.
        val candidatas = mutableListOf<Peca>()
        for (peca in pecas) {
            if (peca.cor == cor) candidatas.add(peca)
        }
        for (peca in candidatas) {
            for (y in 1..8) {
                for (x in 1..8) {
                    if (lanceLegal(peca, x, y) != null) return true
                }
            }
        }
        return false
    }

    fun jogar(lance: Lance) {
        lance.aplicar(pecas)
        if (lance.peca !in jaMoveram) jaMoveram.add(lance.peca)
        if (lance.torre != null) jaMoveram.add(lance.torre)
        val peca = lance.peca
        peaoQueAvancouDuas = if (peca is Peao && abs(lance.y - lance.yInicial) == 2) peca else null
    }
}

// A lista guarda as peças que continuam em jogo. Cada peça guarda a sua posição.
class Tabuleiro {
    private val pecas = mutableListOf<Peca>()
    private val regras = Regras(pecas)
    var vez = Cor.BRANCA
        private set
    var terminou = false
        private set

    init {
        prepararLado(Cor.BRANCA, 1, 2)
        prepararLado(Cor.PRETA, 8, 7)
    }

    private fun prepararLado(cor: Cor, linha: Int, linhaPeoes: Int) {
        pecas.add(Torre(1, linha, cor))
        pecas.add(Cavalo(2, linha, cor))
        pecas.add(Bispo(3, linha, cor))
        pecas.add(Rainha(4, linha, cor))
        pecas.add(Rei(5, linha, cor))
        pecas.add(Bispo(6, linha, cor))
        pecas.add(Cavalo(7, linha, cor))
        pecas.add(Torre(8, linha, cor))
        for (x in 1..8) {
            pecas.add(Peao(x, linhaPeoes, cor))
        }
    }

    // A notação das casas usa uma letra minúscula de a a h e um algarismo de 1 a 8.
    private fun casaValida(casa: String): Boolean {
        return casa.length == 2 && casa[0] in 'a'..'h' && casa[1] in '1'..'8'
    }

    fun pecaEm(casa: String): Peca? {
        if (!casaValida(casa)) return null
        return regras.pecaEm(casa[0] - 'a' + 1, casa[1] - '0')
    }

    fun mover(origem: String, destino: String, promocao: Char = 'D'): String {
        if (terminou) return "A partida terminou."
        if (!casaValida(origem) || !casaValida(destino)) return "Casa inválida."
        val peca = pecaEm(origem)
        if (peca == null) return "A casa de origem está vazia."
        if (peca.cor != vez) return "Essa peça não tem a vez."

        val x = destino[0] - 'a' + 1
        val y = destino[1] - '0'
        val lance = regras.lanceLegal(peca, x, y)
        if (lance == null) return "Jogada ilegal."
        val promover = peca is Peao && (y == 1 || y == 8)
        val escolha = promocao.uppercaseChar()
        if (promover && escolha !in "DTBC") return "Escolha D, T, B ou C para a promoção."

        regras.jogar(lance)
        if (promover) {
            pecas.remove(peca)
            val novaPeca = when (escolha) {
                'T' -> Torre(x, y, vez)
                'B' -> Bispo(x, y, vez)
                'C' -> Cavalo(x, y, vez)
                else -> Rainha(x, y, vez)
            }
            pecas.add(novaPeca)
        }
        var mensagem = "$origem → $destino"
        if (lance.torre != null) mensagem += " (roque)"
        if (lance.captura != null) mensagem += " (captura)"
        if (promover) mensagem += " (promoção a $escolha)"
        vez = vez.oposta()
        val xeque = regras.emXeque(vez)
        if (!regras.haJogadaLegal(vez)) {
            terminou = true
            return mensagem + if (xeque) ". Xeque-mate." else ". Empate por afogamento."
        }
        return mensagem + if (xeque) ". Xeque." else "."
    }

    fun mostrar(): String {
        var texto = ""
        for (y in 8 downTo 1) {
            texto += "$y"
            for (x in 1..8) {
                val peca = regras.pecaEm(x, y)
                val simbolo = when {
                    peca == null -> '.'
                    peca.cor == Cor.BRANCA -> peca.letra
                    else -> peca.letra.lowercaseChar()
                }
                texto += " $simbolo"
            }
            texto += "\n"
        }
        return texto + "  a b c d e f g h"
    }
}

fun main() {
    val jogo = Tabuleiro()
    // Empate por afogamento.
    println(jogo.mover("e2", "e3"))
    println(jogo.mover("a7", "a5"))
    println(jogo.mover("d1", "h5"))
    println(jogo.mover("a8", "a6"))
    println(jogo.mover("h5", "a5"))
    println(jogo.mover("h7", "h5"))
    println(jogo.mover("h2", "h4"))
    println(jogo.mover("a6", "h6"))
    println(jogo.mover("a5", "c7"))
    println(jogo.mover("f7", "f6"))
    println(jogo.mover("c7", "d7"))
    println(jogo.mover("e8", "f7"))
    println(jogo.mover("d7", "b7"))
    println(jogo.mover("d8", "d3"))
    println(jogo.mover("b7", "b8"))
    println(jogo.mover("d3", "h7"))
    println(jogo.mover("b8", "c8"))
    println(jogo.mover("f7", "g6"))

    // A rainha branca vai para e6. O rei preto em g6 está em xeque?
    println(jogo.mover("c8", "e6"))

    println(jogo.terminou)
    println(jogo.mover("h7", "h6"))
    println(jogo.mostrar())
}
