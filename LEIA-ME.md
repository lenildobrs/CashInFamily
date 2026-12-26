# Correção do erro "Module not found: Can't resolve 'recharts'"

Substitua `package.json` e `package-lock.json` na raiz do projeto por estes dois arquivos. Depois:

    npm install
    npm run build
    git add package.json package-lock.json
    git commit -m "restaura recharts"
    git push

(Alternativa sem ZIP: rodar `npm install recharts` na pasta do projeto e commitar os dois arquivos.)
