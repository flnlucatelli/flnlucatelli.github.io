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
