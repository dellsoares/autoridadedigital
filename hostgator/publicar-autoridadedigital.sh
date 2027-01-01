#!/usr/bin/env bash
# Publicação do site estático gerado pelo GitHub Actions na HostGator.
# Sincroniza arquivos normalmente e remove somente páginas/artigos identificados
# no manifesto do CMS, com validação de slug e marcador de conteúdo gerenciado.

set -Eeuo pipefail

# O Cron do cPanel costuma ter PATH reduzido. Incluímos os caminhos usuais.
export PATH="/usr/local/cpanel/3rdparty/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
GIT_BIN="$(command -v git || true)"
RSYNC_BIN="$(command -v rsync || true)"
TAR_BIN="$(command -v tar || true)"
PHP_BIN="$(command -v php || true)"
[[ -n "$GIT_BIN" ]] || { echo "ERRO: git não encontrado no cPanel."; exit 1; }
[[ -n "$RSYNC_BIN" ]] || { echo "ERRO: rsync não encontrado no cPanel."; exit 1; }
[[ -n "$TAR_BIN" ]] || { echo "ERRO: tar não encontrado no cPanel."; exit 1; }

HOME_DIR="${HOME:?HOME não definido}"
SOURCE_REPO="$HOME_DIR/repositories/autoridadedigital"
DEPLOY_REPO="$HOME_DIR/repositories/autoridadedigital-hostgator"
PUBLIC_DIR="$HOME_DIR/public_html"
BRANCH="hostgator-deploy"

log() { printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"; }
fail() { log "ERRO: $*"; exit 1; }

[[ -d "$SOURCE_REPO/.git" ]] || fail "Não encontrei o repositório-fonte em $SOURCE_REPO."
[[ -d "$PUBLIC_DIR" ]] || fail "Não encontrei a pasta pública em $PUBLIC_DIR."

REPO_URL="$("$GIT_BIN" -C "$SOURCE_REPO" remote get-url origin)"
[[ -n "$REPO_URL" ]] || fail "Não consegui identificar o endereço remoto do GitHub."

prepare_deploy_repo() {
  mkdir -p "$(dirname "$DEPLOY_REPO")"

  if [[ ! -d "$DEPLOY_REPO/.git" ]]; then
    log "Criando cópia separada da branch $BRANCH."
    "$GIT_BIN" clone --depth 1 --single-branch --branch "$BRANCH" "$REPO_URL" "$DEPLOY_REPO"
  fi

  "$GIT_BIN" -C "$DEPLOY_REPO" fetch --prune origin \
    "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"
  "$GIT_BIN" -C "$DEPLOY_REPO" reset --hard "origin/$BRANCH"

  [[ -s "$DEPLOY_REPO/index.html" ]] || fail "A branch $BRANCH não contém index.html na raiz."
  [[ -s "$DEPLOY_REPO/blog/index.html" ]] || fail "A branch $BRANCH não contém blog/index.html."
}

RSYNC_EXCLUDES=(
  --exclude='.git/'
  --exclude='.htaccess'
  --exclude='.well-known/'
  --exclude='cgi-bin/'
  --exclude='admin/'
  --exclude='.central-ws/'
  --exclude='private/'
  --exclude='storage/'
  --exclude='uploads/'
  --exclude='media/'
  --exclude='backups/'
  --exclude='logs/'
  --exclude='tmp/'
  --exclude='.env'
  --exclude='.env.*'
  --exclude='CMS-CONTENT-STATE.json'
  --exclude='CMS-EXPORT-README.txt'
  --exclude='CMS-EXPORT-MANIFEST.json'
)

cms_state_rows() {
  local manifest="$DEPLOY_REPO/CMS-CONTENT-STATE.json"
  [[ -s "$manifest" ]] || return 0
  [[ -n "$PHP_BIN" ]] || fail "PHP CLI não encontrado para validar CMS-CONTENT-STATE.json."
  [[ -f "$manifest" && ! -L "$manifest" ]] || fail "Manifesto CMS inválido ou link simbólico."
  "$PHP_BIN" -r '
    $file=$argv[1];
    $raw=@file_get_contents($file);
    $state=$raw===false?null:json_decode($raw,true);
    if(!is_array($state)||($state["schema"]??"")!=="central-ws-content-state/1"){
      fwrite(STDERR,"CMS-CONTENT-STATE.json inválido ou schema desconhecido.\n"); exit(2);
    }
    $seen=[];
    $reserved=["admin","blog","wshub","assets","shared","content","scripts","_site","wsvip","api","vendor"];
    foreach(["deleted","suppressed"] as $group){
      $items=$state[$group]??[];
      if(!is_array($items)){fwrite(STDERR,"Lista CMS inválida: $group.\n");exit(2);}
      foreach($items as $item){
        if(!is_array($item))continue;
        $kind=$item["kind"]??""; $slug=$item["slug"]??"";
        if(!in_array($kind,["page","post"],true)||!is_string($slug)||!preg_match("/^[a-z0-9]+(?:-[a-z0-9]+)*$/D",$slug))continue;
        if($kind==="page"&&in_array($slug,$reserved,true))continue;
        $key=$kind.":".$slug;
        if(isset($seen[$key]))continue;
        $seen[$key]=true;
        echo $kind,"\t",$slug,"\n";
      }
    }
  ' "$manifest"
}

process_cms_content_state() {
  local mode="${1:-apply}"
  local tmp="$HOME_DIR/.cms-content-state-${BASHPID}.tsv"
  local kind slug target marker
  [[ -s "$DEPLOY_REPO/CMS-CONTENT-STATE.json" ]] || return 0
  if ! cms_state_rows > "$tmp"; then
    rm -f -- "$tmp"
    fail "Não foi possível validar o manifesto de exclusões do CMS."
  fi
  while IFS=$'\t' read -r kind slug; do
    [[ -n "$kind" && -n "$slug" ]] || continue
    case "$kind" in
      page)
        target="$PUBLIC_DIR/$slug"
        marker="$target/index.html"
        if [[ -f "$marker" ]] && grep -Fqi 'cms-managed-page' "$marker" && grep -Fqi "https://wendellsoares.jor.br/$slug/" "$marker"; then
          if [[ "$mode" == "testar" ]]; then
            log "SIMULAÇÃO: removeria página CMS $slug/ e assets/pages/$slug/."
          else
            rm -rf -- "$target"
            [[ ! -e "$PUBLIC_DIR/assets/pages/$slug" ]] || rm -rf -- "$PUBLIC_DIR/assets/pages/$slug"
            log "Página CMS removida de public_html: $slug/"
          fi
        elif [[ -e "$target" ]]; then
          log "Preservada $slug/: não foi encontrado o marcador de página gerenciada pelo CMS."
        fi
        ;;
      post)
        target="$PUBLIC_DIR/blog/$slug"
        marker="$target/index.html"
        if [[ -f "$marker" ]] && grep -Fqi "https://wendellsoares.jor.br/blog/$slug/" "$marker"; then
          if [[ "$mode" == "testar" ]]; then
            log "SIMULAÇÃO: removeria artigo CMS blog/$slug/."
          else
            rm -rf -- "$target"
            log "Artigo CMS removido de public_html: blog/$slug/"
          fi
        elif [[ -e "$target" ]]; then
          log "Preservado blog/$slug/: canonical não corresponde ao artigo gerenciado esperado."
        fi
        ;;
    esac
  done < "$tmp"
  rm -f -- "$tmp"
}

case "${1:-testar}" in
  testar)
    prepare_deploy_repo
    cms_state_rows >/dev/null
    log "Simulação: nada será alterado em public_html."
    "$RSYNC_BIN" -avn --no-perms --no-owner --no-group --itemize-changes \
      "${RSYNC_EXCLUDES[@]}" "$DEPLOY_REPO/" "$PUBLIC_DIR/"
    process_cms_content_state testar
    log "Fim da simulação."
    ;;

  backup)
    BACKUP_DIR="$HOME_DIR/backups"
    mkdir -p "$BACKUP_DIR"
    BACKUP_FILE="$BACKUP_DIR/public_html-antes-deploy-$(date '+%Y%m%d-%H%M%S').tar.gz"
    log "Criando backup de $PUBLIC_DIR em $BACKUP_FILE."
    "$TAR_BIN" -czf "$BACKUP_FILE" -C "$HOME_DIR" public_html
    log "Backup concluído: $BACKUP_FILE"
    ;;

  atualizar)
    prepare_deploy_repo
    cms_state_rows >/dev/null
    log "Sincronizando o site gerado para public_html."
    "$RSYNC_BIN" -av --no-perms --no-owner --no-group \
      "${RSYNC_EXCLUDES[@]}" "$DEPLOY_REPO/" "$PUBLIC_DIR/"
    process_cms_content_state apply
    log "Sincronização concluída."
    ;;

  *)
    echo "Uso: $0 {testar|backup|atualizar}"
    exit 2
    ;;
esac
