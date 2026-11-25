import fs from 'node:fs';
import path from 'node:path';

// Curated high-resolution distinct images for porcelain, ceramics, and Baldocer tiles
const CERAMICS_COVERS = [
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh5RLZ5R_ocxC8pzjjSGpkwGc43CTui0wrXS_RnIBSpcYa0De3QFwaoDXjj3OUWVrrI-OhZSKMDD6rP1CnULlLYwtr34MfrXyaPCVoBM_erLPJ3XxqUvZKCo4v_Vsjg229JZPLfz8E-ugjc90iultIGB26YT-Z93UstIWSgLk7ToL641Vly7phetbXOBaJv/w1200-h630-p-k-no-nu/oded_baldicer_Split_image_comparison_of_two_porcelain_tile_fl_dac2f14d-c0be-4229-a137-e8672554cc82_0.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgh9Cea-eHDvfN42oG-AkLMmCsqwh8fCnboWe442rNLX2BCu-y25Uyyx6gRlePuKa5Er_m_yIiBExl_qFwG4SM7qrTN7zTUOkJsKyhPly2sGIWnpsVptCXWcTI1edlFo41KKCS_g5n3SeODWmdBa3udMbw2nCSA3IQBW2iqihU6wDhQsnNj_Vwx4HdOdu1a/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%204,%202025,%2010_01_16%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjiuljHyNsqTpRTVva8myVpq0mkYlOGiq-a7DpHOg03s0_QVdA9HmZZA9eb0jyQL6GK4aNLms4SUiqlJLNQkMuBtUXiMD6ycxxKhYI4NuMJicabl2dtf8tCxqKX0mUdcp24NjiNpHcGnNuPZeA1rVYDOjVBQN62HAZbMRpxxHDKPHu5Whd5iJy8O0C4cd73/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Oct%2030,%202025,%2004_23_08%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjO625zuLV4Koie5OibdJId5X7j66-wwRijVnLUwxmfE7g526Q0mv4l-LbWRnyNd_wtg89qP5_n7AfRivvogcsopMpJ6AAUmItXLYNACNeJxMZbYtBlrDGONoPnIHtL8RWFkVc6pXLFKTl86vRUUi_Kg1Sf8B7QFbltJu9r0vIlSH7DWlLsS5yAMZNDPOJq/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2012,%202025,%2009_40_09%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgU9g_fCkoq1eB3ehXWT1MCrfiXnseW6FICTet22ECYmn2X-2VZm1QK75T9SlaY7ukvoYdg0xtAz28dkplk5kXdcF3WWlTguJT1ms5Oeyk-KyR8UXYR83jl99_FQ0Rh7MdB8EDK0mi0MAPrIglqVh89sVi4wefov1IvYP3ReNTC4ep0HuQhtLSnBXDDutFW/w1200-h630-p-k-no-nu/Gemini_Generated_Image_agy0d5agy0d5agy0.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhZixvD7RPxpKOOlunHUgMHF-ROWQV6k3LEOwCmCw7yeNAdRRKH5JOW1SMaY_qBf6dVAKHZAdd5AV9zHL1_0Ku9ZsEt9LfvM_21u1tJcEOvUlsbZ5F3gjQlutSKJHbHoChAbCRiZJYrYHhyXF3sV44nTS731sZtwj4u-tA1ggJbNnl89IiiFiedirqbFwTR/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2012,%202025,%2008_36_54%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgdMUKpbNo-ETroNCqTQ0VCaFyoxZJtjHkLQWFIUHbyl77-S_2pHMq8hlyDGFL9ixDalDvn4NISMpHDaWdSjO95MHnFmClmV-q7lOX-RQdsX329GzpwKovEOmB_z2-c7o0YZUYRjvPZzmfcA6FTWyI2k7kyFt-I8e8ExsD1znQybtjNm6mF04GNUtpho4oA/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2013,%202025,%2011_47_22%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhSJBTVBQhNAWv7heiJOISwtslsCYXwvWuWzBiXRAteGiqbhhaeFEgDWU3JiabNpbElvEJk9zncrh7Fv0wDhzVFffLFpgra72QfdLeq2ktTbVkKtbP07ImlU3o0C5QNUb_4Zjg82iLuC1Ky2zkr2RnlY05IpsAUhbzj0PdMm0RAj3xY43855AzJmLBImNJ6/w1200-h630-p-k-no-nu/A_high-resolution_photograph_showcases_a_spacious__ONE_BRAND.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjs8Pvn7XRf7jPwCh1q2OoACJps1DuT1Xz-tHYwwW1VndTlk9cNTezAbW_jXszSLInGS7bAE4Hi0vq_8-y7OJ-a2tdW_7wDwBMzQbO20IOFd4nrIZeg3_hyphenhyphenterV-Fi5PvZBjqHG0T8hHvC1hIQp58oFCL8L4CG_3egv3nr3JhZ9Yozr0-flru5Vlpw5_Xbd/w1200-h630-p-k-no-nu/BALDOCER_world_01.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjNlOwE3Za7gAkZnMLw2Xdoq-6A-6w3a8Ko050qKu3gKf2BgAaPZQTgnxKt_ON0yLA-xqg4_dJNutDn02eqVQHtaqXXucNzuVJmwnAYK_MYO3zjgeZCXfcNDvIbmY3kTzO54807KRWEHhz6glnzgfD6uYg8YJxxULZxO8iBrw6G2f2mqeHgigLkjFAaiKBz/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2012,%202025,%2009_40_22%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiHweuLVaM7W01AJNgkKjac97EIEbsgSPSRjSuIeXX9Q8zVcSG9jRCRvTq-XqEhrcYlz3JgybD_aF4Aa5PoUK3q1WhtXINx8g8axILB6xSmTKilI4XZIFxxu8Gj9hjiPWlOBDGX3M1LmElPbvsrbeMPbXEjoSHaL31srnIh_zXFAIhLTPcyglHpoV971Ndp/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2011,%202025,%2012_26_33%20AM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgnJLbghJ_YHQu9Nk2mcZfOeg36O8Q66NT3QbA2cuWAjgLvICy9rTJQNn4ANim-VNakGiV0zZzSfyIg5iXxor_dRcmvPr4oMpXnVN5Csrlo7YaghFwKhgtKPzHZxP0igfmrxkZ6cgVPOf_t9cYawNweloxLfMj-0o43KROLhuSaTyU-6PK98hSsnZpZ0Sru/w1200-h630-p-k-no-nu/A_high-resolution_advertisement_showcases_Baldocer_base_4x5.jpg",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg9HZEA_NzoESsbMx5bNKDTIYYNHPp0qQYN51PWbzUDKb1eFp-Vusg5FzxfIDyV_gus0TvgL_aZTaR4MNxwSQ04wec7ZS00VPJy_ouINQ_4v_JASqg4AhchENwm8naypsBASUoOx9r-tjj72_cOSg5HDhAH_ro_N_uDRRZpIcyyCEGxsnT66WTnvFS65AlE/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%203,%202025,%2009_03_44%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjm_ivE5vLvkShesxe5uMjcibGiBA1meNU4RSK43ZTqVu1cTBloX5Y-mlex8LPxHKYiqG7jUx2x2w-_NobBTmPxE2_BdaBk8Oz034jA69z900IX321iYiERbOcE80_YstEaCtKeJlvqD6IJpMOQpiAlWXsaTSyAfA4ZWZ8jmk3UcfXCwtVWz9JVP6Bizjk3/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2011,%202025,%2010_02_18%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjXhJke9EF5mB46PXsL3qhvNUEaUnjqNrzqAFByu9LKkmFY2QpRQLHeFhAKRiKi7TPze1gL881AEQmKVwdQXkIm3ZvDMupl5mnm1db9Ratr41dZmaoy-OhcXwV2fzJcKGXrTt9fbOju0TBTm0RqgZA2X9X3XM3J9O1ZHkJbg8Dr5fRvwjbg5hzJtEeZIkm3/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Dec%207,%202025,%2011_13_38%20PM.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg1IF1dx08jy4-adrRj2FQfB67sTLB8ISc7EmDjd3rl_NxvQrjqIQki0rJ79RE9pZyBG-8Kqj37aRhGJlSTU15q4ywSBJr-dnjnfe3icCK50vx9cDGyDP6EulikboonQ_adLoV9tyj6Is41l5iumdPI1T-_OVmEgW6Ezb_XtrOeE3E5pkgmPsJvsNkvxDUV/w1200-h630-p-k-no-nu/BALDOCER_world_01.png",
  "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgJmqNDSD7rPs-WMAvuQtU8QKMJBSmOC_Vus1GFbkUAXvEwNki0VeqA3ggTS-qu6T3ZrU1x1vRILAj9Mz6dVkSevDIPsrRwa1aMlEQSC_p6-FESUyJjgSSlZdjeyyMlQfCYZbsYUBB-K6iaRoHuK3dFvTClBQcHtc3utzUoJJgKKtaThQ5hzgEGYiryK6X1/w1200-h630-p-k-no-nu/branding_overlay_dark_2048x2048.png",
];

const dir = 'src/content/blog-posts';
const files = fs.readdirSync(dir).filter((f) => f.includes('ceramics'));

files.forEach((file, index) => {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Choose a unique high-res image for each post
  const assignedImage = CERAMICS_COVERS[index % CERAMICS_COVERS.length];

  // Update heroImage and images in frontmatter
  if (content.includes('heroImage:')) {
    content = content.replace(/heroImage: "[^"]*"/, `heroImage: "${assignedImage}"`);
  } else {
    content = content.replace(/^---/m, `---\nheroImage: "${assignedImage}"`);
  }

  content = content.replace(/images: \[[^\]]*\]/, `images: ["${assignedImage}"]`);

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Assigned unique image to ${file}`);
});
