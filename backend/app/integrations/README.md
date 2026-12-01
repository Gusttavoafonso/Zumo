# Integrações

O módulo recebe um `MeetingIntegrationPayload` e o encaminha para um provider.
O pipeline de processamento não conhece plataformas externas.

## Criar um provider

Um provider registrado pode ser chamado diretamente pelo `IntegrationService`.
Para também incluí-lo no disparo automático após o processamento da reunião,
siga todos os passos abaixo:

1. Crie `app/integrations/providers/<nome>.py`, herde de `IntegrationProvider`,
   registre com `@register_provider("<nome>")` e implemente
   `send(payload) -> IntegrationResult`.
2. Importe a classe em `app/integrations/providers/__init__.py`. Exporte-a em
   `app/integrations/__init__.py` se ela também fizer parte da interface pública
   do pacote.
3. Adicione as configurações necessárias a `Settings` em
   `app/core/config.py`, usando nomes de variáveis de ambiente consistentes.
   Mantenha a integração desativada por padrão e valide entradas que possam
   causar chamadas inválidas ou acesso fora do destino configurado.
4. Acrescente a flag do provider à função `enabled_providers_from_settings()`
   em `app/integrations/delivery.py`. Essa lista controla quais providers são
   selecionados no disparo automático e no reenvio manual. Registrar a classe,
   sozinho, não habilita o disparo automático.
5. Configure as variáveis no `.env.example` e no Docker Compose, quando
   necessário. Para dependências externas, como arquivos ou volumes, documente
   como disponibilizá-las tanto ao `backend` quanto ao `worker`.
6. Documente a configuração neste guia e no README principal se ela mudar o uso
   da aplicação.

O fluxo automático entrega o resultado persistido quando a reunião termina; não
é necessário chamar o provider no pipeline de processamento. O serviço de
entrega cuida do registro de cada envio, evita repetir entregas bem-sucedidas e
isola falhas entre providers. A rota manual de reenvio usa a mesma lista de
providers habilitados.

```python
from app.integrations.base import IntegrationProvider
from app.integrations.registry import register_provider
from app.schemas.integration import IntegrationResult, MeetingIntegrationPayload


@register_provider("example")
class ExampleProvider(IntegrationProvider):
    name = "example"

    def __init__(self, api_key: str) -> None:
        self.api_key = api_key

    def send(self, payload: MeetingIntegrationPayload) -> IntegrationResult:
        try:
            # Envie o payload para a plataforma externa.
            return IntegrationResult(provider=self.name, success=True)
        except Exception:
            return IntegrationResult(
                provider=self.name,
                success=False,
                error="Não foi possível enviar a reunião para o Example.",
            )
```

## Configuração

`ProviderConfigurationResolver` combina a configuração específica da reunião
com os argumentos explícitos enviados ao `IntegrationService`. Os argumentos
explícitos prevalecem; na ausência deles, o provider pode usar os valores
globais de `Settings` como padrão.

Uma configuração com `enabled=False` impede o envio para aquela reunião. A flag
global, por sua vez, controla a inclusão do provider nas entregas automáticas.

## Uso

```python
service = IntegrationService(
    configuration_resolver=ProviderConfigurationResolver(db=session),
)

result = service.send_persisted_meeting("teste", meeting)
```

## Notion

Compartilhe a database com a integração do Notion. Em Configurações, o campo
**Database ID** aceita o ID de uma database com exatamente uma fonte de dados
(o Zumo resolve a fonte automaticamente) ou o ID direto da fonte
(`data_source_id`). Se a database tiver várias fontes, informe o ID da fonte
em que as páginas devem ser criadas.

A fonte de dados precisa ter as propriedades abaixo com estes nomes e tipos:

| Nome | Tipo | Uso |
| --- | --- | --- |
| `Name` | `title` | Título da reunião |
| `meeting_id` | `number` | Identificador usado para evitar páginas duplicadas |
| `Status` | `select` | Status da página |
| `Data` | `date` | Enviada quando a reunião tem data |

**Testar conexão** verifica o token, o acesso e a resolução do destino. A
validação das propriedades ainda não faz parte desse teste. Por isso, o status
**Connected** confirma o acesso ao destino, mas não garante que o schema permita
criar uma página.

## Obsidian

No detalhe da reunião, use **Abrir no Obsidian** para criar a nota no dispositivo
ou **Baixar .md** para importar o arquivo manualmente. O histórico de entregas
existente continua disponível para consulta.
