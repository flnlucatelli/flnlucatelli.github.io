class Rainha(var posicaoX: Int, var posicaoY: Int)

fun main() {
    val branca = Rainha(4, 1)
    val preta = Rainha(4, 8)
    val outra = branca
    outra.posicaoY = 3

    println(branca.posicaoY)
    println(preta.posicaoY)
}
