// Lê as palavras de uma jogada, mesmo que haja vários espaços entre elas.
private fun palavrasDaJogada(entrada: String): List<String> {
    val palavras = mutableListOf<String>()
    var palavra = ""
    for (carater in entrada) {
        if (carater.isWhitespace()) {
            if (palavra != "") palavras.add(palavra)
            palavra = ""
        } else {
            palavra += carater
        }
    }
    if (palavra != "") palavras.add(palavra)
    return palavras
}

// Modo para duas pessoas no mesmo terminal.
fun jogarNaConsola() {
    val jogo = Tabuleiro()
    println("Introduz a origem e o destino, por exemplo e2 e4. Para sair, escreve sair.")
    println("Na promoção, podes juntar D, T, B ou C, por exemplo a7 a8 C.")

    while (!jogo.terminou) {
        println(jogo.mostrar())
        val lado = if (jogo.vez == Cor.BRANCA) "brancas" else "pretas"
        print("Jogam as $lado > ")
        val entrada = readlnOrNull()
        if (entrada == null) return
        if (entrada.trim().lowercase() == "sair") return

        val palavras = palavrasDaJogada(entrada.lowercase())
        if (palavras.size !in 2..3) {
            println("Indica duas casas e, se necessário, a peça de promoção.")
            continue
        }
        var escolha = "d"
        if (palavras.size == 3) escolha = palavras[2]
        if (escolha.length != 1 || escolha[0] !in "dtbc") {
            println("Escolhe D, T, B ou C para a promoção.")
            continue
        }
        println(jogo.mover(palavras[0], palavras[1], escolha[0]))
    }
    println(jogo.mostrar())
}
