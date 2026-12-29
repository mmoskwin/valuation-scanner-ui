#!/bin/bash
set -e
npm run build
rm -rf ../valuation-scanner/src/main/resources/static/*
cp -r ./dist/* ../valuation-scanner/src/main/resources/static
