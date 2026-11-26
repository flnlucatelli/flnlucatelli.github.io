fun main(args: Array<String>) {
    if (args.size > 0 && args[0] == "jogar") {
        jogarNaConsola()
    } else {
        demonstracao()
    }
}

fun demonstracao() {
    val jogo = Tabuleiro()
    println(jogo.mostrar())
    println()

    // Antes de executar: qual destas cinco tentativas vai falhar?
    println(jogo.mover("c1", "g5"))
    println(jogo.mover("e2", "e4"))
    println(jogo.mover("d7", "d5"))
    println(jogo.mover("e4", "d5"))
    println(jogo.mover("g8", "f6"))
    println()
    println(jogo.mostrar())

    // Experimenta: acrescenta aqui uma jogada das brancas.
}
