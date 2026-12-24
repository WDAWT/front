#!/bin/sh
# Starts the web server of the image.
set -eu
: "${API_URL:?set it to the address of the API, such as https://api.example.com}"
# Only these two: the other names with a $ belong to nginx.
envsubst '${API_URL} ${APP_VERSION}' </etc/nginx/nginx.conf.template >/dev/shm/nginx.conf
exec nginx -c /dev/shm/nginx.conf -g 'daemon off;'
