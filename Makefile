uuid := $(shell jq -r ".uuid" extension/metadata.json)
dist := .dist

.DEFAULT_GOAL := help

.PHONY: extension
extension: ${dist}/${uuid}.tgz

#### Utilities ####
${dist}:
	mkdir -p ${dist}/
	echo "*" > ${dist}/.gitignore

.PHONY: clean
clean:
	rm -rfv ${dist}/

#### The extension itself ####
.PHONY: install
install: ${dist}/${uuid} | ${dist}
ifneq ($(shell id -u), 0)
	$(error "The '$@' target must be run as root.")
endif
	$(shell false)
	mkdir -pv /usr/share/gnome-shell/extensions
	cp -rvf ${dist}/${uuid} /usr/share/gnome-shell/extensions
	machinectl shell gdm@ /usr/bin/gnome-extensions enable ${uuid}

${dist}/${uuid}.tgz: ${dist}/${uuid} | ${dist}
	tar czvf $@ -C ${dist}/ ${uuid}

${dist}/${uuid}: $(wildcard extension/*) LICENSE | ${dist}
	mkdir -p $@
	touch $@
	cp $(wildcard extension/*) $@
	cp LICENSE $@

####  ####

.PHONY: help
help:
	@# https://stackoverflow.com/a/26339924/19233860
	@echo Possible targets:
	@LC_ALL=C $(MAKE) -pRrq -f $(firstword $(MAKEFILE_LIST)) : 2>/dev/null | awk -v RS= -F: '/(^|\n)# Files(\n|$$)/,/(^|\n)# Finished Make data base/ {if ($$1 !~ "^[#.]") {print $$1}}' | sort | grep -E -v -e '^[^[:alnum:]]' -e '^$@$$' | xargs printf "\t%s\n"
