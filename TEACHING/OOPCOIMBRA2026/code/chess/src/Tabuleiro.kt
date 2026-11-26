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
