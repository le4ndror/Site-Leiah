# Site LEIAH · publicação

O site e o painel Python rodam na mesma origem. O tema original vem ativo. Pelo link **Acesso administrativo** no rodapé, entre como `root` e ative o Natal; a escolha vale para todos na próxima abertura ou atualização da página. No mesmo painel é possível restaurar o original. O SQLite fica no volume `site_data` (não use `docker compose down -v` se quiser preservá-lo).

## Gerenciar a equipe

No rodapé, abra **Acesso administrativo**, entre como `root` e selecione **Gerenciar equipe**. Cadastre o nome e escolha **Professores** ou **Alunos**. Você também pode adicionar foto, cargo ou curso, descrição, perfil no GitHub e link complementar. Para alterar ou excluir um perfil, use **Editar** na lista de perfis publicados.

As alterações aparecem na seção **Equipe**. Fotos e links são públicos; publique-os somente com a autorização necessária. A atualização cria a tabela automaticamente no SQLite e importa, uma única vez, os professores que já apareciam no site.

## Servidor com Git, Python 3 e Docker Compose

Depois de enviar estas alterações ao GitHub, execute no servidor:

```sh
git clone https://github.com/le4ndror/Site-Leiah.git
cd Site-Leiah
python3 setup_root.py          # informa a senha sem exibi-la
docker compose up -d --build
```

Se o repositório for privado, configure no servidor uma chave de deploy somente leitura e clone por SSH. O Compose usa o checkout local, não precisa de token do GitHub. Para publicar uma mudança já enviada à branch `main`, entre na pasta e execute `git pull --ff-only && docker compose up -d --build`. Isso não configura deploy automático por push.

Configure o proxy HTTPS do seu domínio para encaminhar ao `127.0.0.1:8080` no mesmo servidor. Não exponha diretamente essa porta: o cookie do painel exige HTTPS. Não use GitHub Pages ou um servidor de arquivos na raiz do projeto: eles não executam o backend. A imagem serve apenas os recursos públicos. A credencial fica fora do repositório e da imagem. Para trocar a senha, execute `python3 setup_root.py` e `docker compose up -d --force-recreate`. Reiniciar o serviço encerra as sessões, mas mantém o tema.

## Teste local sem Docker

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
python3 setup_root.py  # se ainda não houver credencial local
LOCAL_HTTP=1 .venv/bin/gunicorn --preload --bind 127.0.0.1:8000 app:app
```

Abra `http://127.0.0.1:8000`. Use `LOCAL_HTTP=1` apenas para esse teste na própria máquina. Para rodar os testes: `.venv/bin/python -m unittest test_panel`.
