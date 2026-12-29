# Pergunta as duas chaves de Sandbox da Plaid e guarda nas variaveis do usuario.
# Os valores nunca aparecem na tela nem vao para arquivo.

function Save-PlaidKey([string]$Nome, [string]$Rotulo) {
    foreach ($tentativa in 1..3) {
        $seguro = Read-Host "Cole o $Rotulo e aperte Enter" -AsSecureString
        $valor = [Net.NetworkCredential]::new('', $seguro).Password -replace '[\s\x00-\x1f]', ''
        if ($valor -match '^[0-9a-zA-Z]{20,64}$') {
            [Environment]::SetEnvironmentVariable($Nome, $valor, 'User')
            $gravado = [Environment]::GetEnvironmentVariable($Nome, 'User') -ceq $valor
            Write-Host "$Rotulo gravado: $gravado ($($valor.Length) caracteres)"
            return
        }
        Write-Host "Nao gravei: chegaram $($valor.Length) caracteres e isso nao parece uma chave. Tente colar com o botao direito do mouse."
    }
    Write-Host "$Rotulo NAO foi gravado."
}

Write-Host 'O que voce colar aparece como asteriscos.'
Save-PlaidKey 'PLAID_CLIENT_ID' 'Client ID'
Save-PlaidKey 'PLAID_SECRET' 'secret de Sandbox'
Write-Host 'Fim. Pode voltar para o Claude.'
