package com.daybuilder.dto;

// color is optional: a hex value like "#7657d4". When it is left out on
// create a color is picked automatically; on update the old one is kept.
public record CategoryRequest(String name, String color) {
}
