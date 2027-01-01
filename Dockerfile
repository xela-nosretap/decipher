FROM busybox:1.37.0-musl
COPY index.html style.css game.js /www/
USER 65534:65534
EXPOSE 8080
CMD ["httpd", "-f", "-p", "8080", "-h", "/www"]
