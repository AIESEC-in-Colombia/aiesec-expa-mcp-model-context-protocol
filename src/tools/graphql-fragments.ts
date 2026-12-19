export const PAGING_FIELDS = `
      paging {
        total_items
        total_pages
        current_page
      }`;

export const PROGRAMME_FIELDS = `
          programme {
            id
            short_name
          }`;

export const CONTACT_DETAIL_FIELDS = `
        contact_detail {
          phone
          country_code
        }`;

export const PERSON_ATTRIBUTION_FIELDS = `
        lc_alignment {
          id
          keywords
        }
        latest_academic {
          organisation_name
        }`;

export const OPPORTUNITY_CORE_FIELDS = `
        id
        title
        ${PROGRAMME_FIELDS}
        host_lc {
          id
          name
        }
        home_mc {
          id
          name
        }`;
