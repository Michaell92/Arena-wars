<template>
  <svg
    class="card-face"
    viewBox="0 0 1024 1536"
    aria-hidden="true"
    font-family="'Times New Roman', 'Liberation Serif', serif"
    fill="#f6e3c6"
    text-anchor="middle"
  >
    <!-- The window follows the inside edge of the shared thorn frame. -->
    <defs>
      <clipPath :id="windowId">
        <path
          d="M218 122 L250 126 H493 L512 143 L531 126 H799 L849 119
             Q871 127 864 157 L879 149 L918 161 L927 182 L937 162
             Q991 190 993 272 L982 266 Q995 292 995 324
             V785 Q993 861 943 888 Q938 924 956 941
             Q905 922 849 941 Q790 964 750 920 H631
             Q592 913 565 898 L536 902 L513 879 L491 901
             Q470 879 432 906 L392 910 L400 919 H260
             Q238 956 195 946 Q130 927 65 941 Q85 912 80 888
             Q30 856 29 781 V317 Q29 288 42 266 L30 274
             Q27 220 71 181 L87 190 L109 226 L130 190 L150 185
             L171 201 L163 177 L180 158 L199 164 L190 143 Z"
        />
      </clipPath>
    </defs>
    <image
      :href="assets.frames[card.race || card.type]"
      width="1024"
      height="1536"
    />
    <image
      :href="card.image"
      :clip-path="'url(#' + windowId + ')'"
      x="26"
      y="120"
      width="972"
      height="840"
      preserveAspectRatio="none"
    />

    <text
      x="525"
      y="92"
      :font-size="titleSize"
      :font-weight="enlarged ? 400 : 700"
    >
      {{ name }}
    </text>

    <!-- The cost seal and its lightning pendant are shared by both decks. -->
    <circle
      cx="927"
      cy="85"
      r="66"
      fill="#08212b"
      stroke="#c79355"
      stroke-width="4"
    />
    <circle
      cx="927"
      cy="85"
      r="59"
      fill="#042431"
      stroke="#468089"
      stroke-width="2"
    />
    <path
      d="M927 134 L881 201 L917 196 L899 257 L981 168 L943 174 L970 134 Z"
      fill="#46bccb"
      stroke="#081016"
      stroke-width="13"
      paint-order="stroke"
    />
    <path
      d="M927 134 L881 201 L917 196 L899 257 L937 185 L901 190 L945 134 Z"
      fill="#e2ffff"
    />
    <text
      x="927"
      y="121"
      :font-size="card.cost > 9 ? 109 : 130"
      fill="#c8faff"
      font-weight="bold"
    >
      {{ card.cost }}
    </text>

    <g v-if="card.type === 'spell'" fill="#edceff">
      <path
        d="M109 33 Q123 88 171 100 Q123 112 109 167 Q95 112 47 100 Q95 88 109 33Z"
      />
      <path d="M109 75 L119 100 L109 125 L99 100Z" fill="#481455" />
    </g>
    <g
      v-else
      font-weight="bold"
      fill="#fff0d6"
      stroke="#240809"
      stroke-width="5"
      paint-order="stroke"
    >
      <!-- Heart, sword and shield always show the live combat values. -->
      <path
        d="M109 196 C84 169 13 128 13 74 C13 21 76 9 109 48 C142 9 205 21 205 74 C205 128 134 169 109 196Z"
        fill="#821a2e"
        stroke="#1c0c0a"
        stroke-width="17"
      />
      <path
        d="M109 196 C84 169 13 128 13 74 C13 21 76 9 109 48 C142 9 205 21 205 74 C205 128 134 169 109 196Z"
        fill="none"
        stroke="#f4c381"
        stroke-width="6"
      />
      <path
        d="M109 181 Q23 116 24 72 Q27 28 68 36 Q102 42 109 61 Q147 18 184 53 Q210 92 109 181Z"
        fill="#5a0f21"
        stroke="none"
      />
      <path
        d="M109 176 L46 113 L108 148 L179 108Z"
        fill="#430916"
        stroke="none"
      />
      <path d="M25 80 Q30 16 95 50 Q45 37 25 80" fill="#ff8777" stroke="none" />
      <text x="109" y="132" :font-size="card.health > 9 ? 121 : 139">
        {{ card.health }}
      </text>

      <g transform="translate(512 1407)">
        <text x="-390" :font-size="card.attack > 9 ? 119 : 139">
          {{ card.attack }}
        </text>
        <text x="390" :font-size="card.defense > 9 ? 119 : 139">
          {{ card.defense }}
        </text>
      </g>
    </g>

    <g v-if="!enlarged">
      <text x="512" y="982" font-size="60" font-weight="bold" fill="#f3d1a5">
        {{ category }}
      </text>
      <text
        x="512"
        y="1099"
        :font-size="Math.min(99, 1670 / heading.length)"
        font-weight="bold"
      >
        {{ heading }}
      </text>
      <text
        v-for="(line, i) in summary"
        :key="i"
        x="518"
        :y="1182 + i * 78"
        :font-size="Math.min(81, 1390 / line.length)"
        fill="#ffefd4"
      >
        {{ line }}
      </text>
    </g>
    <g v-else-if="card.type === 'spell'">
      <text x="512" y="976" font-size="47" fill="#ebceff">Spell</text>
      <text x="512" y="1082" font-size="48" font-weight="bold">
        {{ card.target }}
      </text>
      <path d="M205 1116 H819" stroke="#b99c6a" stroke-width="2" opacity=".6" />
      <text
        v-for="(line, i) in spellLines"
        :key="i"
        x="512"
        :y="1185 + 53 * i"
        font-size="44"
      >
        {{ line }}
      </text>
    </g>
    <g v-else>
      <text x="512" y="976" font-size="43">
        {{ category }}
      </text>

      <g text-anchor="start">
        <image
          :href="assets.feathers"
          x="138"
          y="1028"
          width="86"
          height="82"
        />
        <text x="246" y="1064" font-weight="bold" font-size="44">
          {{ first.title }}
        </text>
        <text x="246" y="1106" font-size="34">{{ first.description }}</text>
        <path
          d="M137 1137 H895"
          stroke="#957c6b"
          stroke-width="2"
          opacity=".4"
        />
        <image :href="assets.rose" x="145" y="1150" width="96" height="84" />
        <text x="246" y="1190" font-weight="bold" font-size="44">
          {{ second.title }}
        </text>
        <text
          v-for="(line, i) in lines"
          :key="i"
          x="246"
          :y="1232 + 39 * i"
          font-size="35"
        >
          {{ line }}
        </text>
      </g>
    </g>
  </svg>
</template>

<script setup>
import { computed } from "vue";
import { assets, rules } from "../../config/index.js";

const props = defineProps({
  card: { type: Object, required: true },
  enlarged: Boolean,
});
const windowId = computed(
  () => "portrait-" + props.card.id + (props.enlarged ? "-detail" : "")
);
const spellLines = computed(() => {
  const lines = [""];
  for (const word of props.card.description.split(" ")) {
    const i = lines.length - 1;
    const line = (lines[i] + " " + word).trim();
    if (line.length > 34) lines.push(word);
    else lines[i] = line;
  }
  return lines;
});
const name = computed(() =>
  props.enlarged ? props.card.name : props.card.shortName || props.card.name
);
const titleSize = computed(() =>
  Math.min(props.enlarged ? 70 : 88, 1230 / name.value.length)
);
const category = computed(() => {
  if (props.card.type === "spell") return "Spell";
  return props.card.race === "spirit" ? "Ally — Spirit" : "Ally — Beast";
});
const heading = computed(() => props.card.magic?.title || props.card.target);
const summary = computed(() => props.card.magic?.summary || props.card.summary);

// A single-ability monster uses its remaining row for its live armor.
const first = computed(() => {
  const { magic, defense } = props.card;
  if (magic.onDeath) return magic;
  const blocked = Math.floor(defense / rules.defenseDivisor);
  return {
    title: `Defense ${defense}`,
    description: blocked
      ? `Blocks up to ${blocked} damage per strike.`
      : "Takes full damage from strikes.",
  };
});
const second = computed(() => props.card.magic.onDeath || props.card.magic);
const lines = computed(() => {
  const text = second.value.description;
  if (text.length <= 39) return [text];
  const split = text.lastIndexOf(" ", Math.ceil(text.length * 0.65));
  return [text.slice(0, split), text.slice(split + 1)];
});
</script>
