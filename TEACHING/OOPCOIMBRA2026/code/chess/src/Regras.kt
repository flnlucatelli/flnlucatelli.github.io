import kotlin.math.abs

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
