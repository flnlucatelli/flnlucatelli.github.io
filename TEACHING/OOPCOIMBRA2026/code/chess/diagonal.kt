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

class Bispo(
    override var posicaoX: Int,
    override var posicaoY: Int
) : Diagonais

fun main() {
    val bispo = Bispo(3, 1)
    println(bispo.emDiagonal(6, 4))
    println(bispo.emDiagonal(3, 4))
    println(bispo.emDiagonal(3, 1))
}
