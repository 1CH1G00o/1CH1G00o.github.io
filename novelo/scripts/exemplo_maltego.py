"""Transformação local no formato XML do Maltego, registrada em locais.json. Serve de teste de compatibilidade."""
import sys
from xml.sax.saxutils import escape

valor = sys.argv[1]
partes = valor.split(".")
print("<MaltegoMessage><MaltegoTransformResponseMessage><Entities>")
for i in range(1, len(partes) - 1):
    print(f'<Entity Type="maltego.Domain"><Value>{escape(".".join(partes[i:]))}</Value><Weight>100</Weight><AdditionalFields><Field Name="link#maltego.link.label">domínio acima</Field></AdditionalFields></Entity>')
print('</Entities><UIMessages><UIMessage MessageType="Inform">Concluído</UIMessage></UIMessages></MaltegoTransformResponseMessage></MaltegoMessage>')
